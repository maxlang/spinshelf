"""Run after fit-parts.mjs on local masks. Needs numpy and scipy.
One joint shape update per iteration, with shared smooth part motion,
camera re-estimation, robust contour residuals and edge-length priors.
"""
import argparse
import json
from pathlib import Path

import numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates

SIZE = 1024
STEP = 5
EYELET_WEIGHT = 39.
MASK_DELTA = 8.


def project(vertices, camera):
    yaw, pitch, focal, roll = camera
    x, y, z = vertices.T
    x, y = 642-x, y-703
    u, depth = np.cos(yaw)*x + np.sin(yaw)*z, np.cos(yaw)*z - np.sin(yaw)*x
    v, depth = np.cos(pitch)*y + np.sin(pitch)*depth, np.cos(pitch)*depth - np.sin(pitch)*y
    d = 1 / ((550 - focal*depth) * (1 + .059*np.sin(yaw)**2))
    uv = np.stack([u*np.cos(roll) - v*np.sin(roll), v*np.cos(roll) + u*np.sin(roll)], axis=1)*d[:, None]
    lo, hi = uv.min(axis=0), uv.max(axis=0)
    scale = SIZE * min(.938/(hi[0]-lo[0]), .898/(hi[1]-lo[1]), 1.29)
    return SIZE/2 + scale*(uv-.5*(lo+hi))


def outline(uv, pairs, reverse):
    # Active-set approximation to visibility. Intersect the real projected
    # triangle edges with a scanline and keep the two extremes. Refresh on
    # every trial, then hold the winning barycentric coordinates for the
    # duration of one local Gauss-Newton step.
    xy = uv[:, ::-1] if reverse else uv
    a, b = pairs.T
    start = np.floor(xy[a, 0] / STEP).astype(int)
    stop = np.floor(xy[b, 0] / STEP).astype(int)
    runs = np.abs(start-stop)
    pos = runs.cumsum()
    k = np.repeat(np.arange(len(runs)), runs)
    n = np.minimum(start[k], stop[k]) + runs[k] + np.arange(1, len(k)+1) - pos[k]
    a, b = a[k], b[k]
    t = (n*STEP - xy[a, 0])/(xy[b, 0]-xy[a, 0])
    val = (1-t)*xy[a, 1] + t*xy[b, 1]
    def first(values):
        peaks = np.full(SIZE//STEP+2, -np.inf)
        np.maximum.at(peaks, n, values)
        winners = np.flatnonzero(peaks[n] == values)
        return winners[np.unique(n[winners],return_index=True)[1]]
    keep = np.concatenate((first(val), first(-val)))
    return a[keep], b[keep], t[keep]


def sdf(mask):
    signed = distance_transform_edt(~mask) - distance_transform_edt(mask)
    signed = gaussian_filter(signed-.5*np.sign(signed), 1.8)
    gy, gx = np.gradient(signed)
    return signed, gx, gy


def solve(folder, sku, heldout, rounds, hold_markers):
    desc = json.loads((folder/f'{sku}.json').read_text())
    regs = desc['regs']
    handles = np.array([row[1:] for row in desc['handles']])
    v = np.fromfile(folder/f'{sku}.v', '<f4').reshape(-1, 12)
    idx = np.fromfile(folder/f'{sku}.i', '<u2').reshape(-1, 3)
    pairs = np.unique(np.sort(np.vstack((idx[:, [0, 1]], idx[:, [1, 2]], idx[:, [2, 0]])), axis=1), axis=0)
    vertices = np.array([642,703,0]) + v[:, :3]*[-550,550,550]
    sqdist = (((vertices[:,None,:]-handles[None,:,:3])/handles[None,:,3:6])**2).sum(2)
    B = np.where(sqdist<26, np.exp(-sqdist*.5), 0)
    # Pin the pre-existing heel stay and taper its boundary into the
    # quarter. Keep in sync with the analytic gradient in fit-parts.js.
    x,y,z=vertices.T
    def cubic(a):
        t=np.clip(a,0.,1.)
        return t*t*(3-2*t)
    free=1-cubic((458-x)/150)*cubic((y-518)/106)*cubic((912-y)/107)
    B *= free[:,None]
    focal = np.array([r['camera'] for r in regs])
    absolute = np.array([r['targets'] for r in regs])
    training = [k for k,r in enumerate(regs) if r['view'] != heldout]
    fields = {k:sdf(np.fromfile(folder/f"{sku}-{regs[k]['view']}.a", 'u1').reshape(SIZE,SIZE)>127)
              for k in training}
    centers = {}
    for side in [1,-1]:
        rings = [slice(pos,pos+length) for pos,length,s in desc['metal'] if s==side]
        centers[side] = (np.array([vertices[sl].mean(0) for sl in rings]), np.array([B[sl].mean(0) for sl in rings]))
    # The last lace and the first eyelet are reserved for validation.
    train_marks = [0,1,2,4,5] if hold_markers else range(7)
    D = handles.shape[0]*3
    sigma = np.concatenate([handles[:,6:].reshape(-1), np.tile([.05,.063,.066,.026],len(regs))])
    # First-order strain along edges of the actual panels. Metal edges
    # have a tighter prior than leather. Lengths are in last coordinates.
    a, b = pairs.astype(int).T
    dxyz = vertices[a] - vertices[b]
    length = np.maximum(.2, np.linalg.norm(dxyz, axis=1))
    material = v[a,9]
    rigid = (material==3)|(material==7)|(material==4)
    # This template packs the sole before the final welt row (tag 6).
    # Locate the boundary from the material instead of a vertex number.
    welt=np.flatnonzero(v[:,9]==6)
    if not len(welt) or len(welt)!=welt[-1]-welt[0]+1:
        raise ValueError('Check welt topology')
    sole = a<=welt[-1]
    edge_weight = np.where(rigid, 1/.028, np.where(sole, 1/.047, 1/.077))
    strain = (B[a]-B[b])[:,:,None] * (dxyz*edge_weight[:,None]/length[:,None]**2)[:,None,:]
    Jstrain = strain.reshape(len(a),-1)
    prior = np.diag(5.5**2/sigma**2)
    prior[:D,:D] += .15*(Jstrain.T@Jstrain)
    # A weak prior on long product lenses keeps the underside of the sole
    # from dominating front-quarter views. No lens change for withheld views.
    bias = np.zeros(len(sigma))
    for k in training:
        i = D+4*k
        bias[i+1]=.033-focal[k,1]
        bias[i+2]=.1-focal[k,2]
        prior[i+1,i+1]+=49000
        prior[i+2,i+2]+=29000

    def eval_model(params, gradient=True):
        weights = params[:D].reshape(-1,3)
        cameras = focal + params[D:].reshape(-1,4)
        world = vertices + B@weights
        cost, errors = 0, []
        H, g = prior.copy(), prior@(params-bias)
        for k in training:
            camera = cameras[k]
            uv = project(world, camera)
            a,b,t = [np.concatenate(c) for c in zip(outline(uv,pairs,False),outline(uv,pairs,True))]
            outer = (1-t[:,None])*uv[a]+t[:,None]*uv[b]
            centers0,Bm = centers[1 if k==0 else -1]
            metal = centers0+Bm@weights
            # Only a few active extrema control the framing adjustment.
            corners = np.unique(np.r_[uv.argmin(0), uv.argmax(0)])
            keys, inv = np.unique(np.r_[a,b,corners],return_inverse=True)
            support = np.vstack((world[keys],metal))
            controls = np.vstack((B[keys],Bm))
            ia,ib = inv[:len(a)],inv[len(a):2*len(a)]
            dots = project(support,camera)[-7:] - absolute[k]
            if hold_markers:
                dots[[3,6]]=0
            dist,dx,dy = [map_coordinates(img,(outer[:,::-1]-.5).T,order=1,mode='nearest') for img in fields[k]]
            normal = np.column_stack((dx,dy))
            # Pseudo-Huber limits pulls from errant crop edges and isolated
            # lace holes. Normalize the scan count to keep costs comparable.
            norm = 580/len(a)
            f = np.sqrt(1+(dist/MASK_DELTA)**2)
            cost += norm*2*MASK_DELTA**2*(f-1).sum()+EYELET_WEIGHT*(dots**2).sum()
            errors.append([np.abs(dist).mean(), np.linalg.norm(dots[train_marks],axis=1).mean()])
            if not gradient:
                continue
            # Differentiate the camera projection only at the active edge
            # samples and metal centers. Cost stays independent of image area.
            J = np.empty((len(a)+14,len(params)))
            J.fill(0)
            base = project(support,camera)
            for i in list(range(D))+list(range(D+4*k,D+4*k+4)):
                if i<D:
                    j=i%3
                    delta = .001*controls[:,i//3]
                    support[:,j]+=delta
                    diff = (project(support,camera)-base)*1000
                    support[:,j]-=delta
                else:
                    c = camera.copy()
                    c[(i-D)%4]+=.00001
                    diff = (project(support,c)-base)*100000
                edge = (1-t[:,None])*diff[ia]+t[:,None]*diff[ib]
                J[:-14,i] = (normal*edge).sum(1)
                J[-14:,i] = diff[-7:].reshape(-1)
            if hold_markers:
                J[[-8,-7,-2,-1]] = 0
            w = np.r_[norm/f,np.full(14,EYELET_WEIGHT)]
            H += J.T@(J*w[:,None])
            g += J.T@(np.r_[dist,dots.ravel()]*w)
        cost += (params-bias)@prior@(params-bias)
        return cost,H,g,errors

    params = np.zeros(len(sigma))
    stages = []
    for iteration in range(rounds+1):
        cost,H,g,errors = eval_model(params)
        print(sku,iteration,round(cost),np.round(errors,2).tolist(),flush=True)
        cameras = focal + params[D:].reshape(-1,4)
        stages.append(dict(weights=params[:D].round(5).tolist(), cameras=cameras.round(7).tolist(),
                           loss=round(float(cost),2),errors=np.round(errors,3).tolist()))
        if iteration==rounds:break
        step=np.linalg.solve(H+np.diag(.07*np.diag(H)), -g)
        # Backtrack after rechecking active correspondences, even when the
        # linearization predicts an improvement.
        for amount in [.7,.35,.175,.0875,.04375]:
            proposal = np.clip(params+amount*step, -2.5*sigma, 2.5*sigma)
            for k in training:
                i = D+4*k+2
                proposal[i] = np.clip(focal[k,2]+proposal[i],.025,.27)-focal[k,2]
            value=eval_model(proposal,False)[0]
            if value < cost-1:
                params=proposal
                break
        else:break
    output = dict(heldout=heldout, hold_markers=hold_markers, stages=stages)
    (folder/f'{sku}-fit.json').write_text(json.dumps(output,separators=(',',':')))


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('folder',type=Path)
    parser.add_argument('--hold-out',choices=['side','quarter','back-quarter'])
    parser.add_argument('--rounds',type=int,default=6)
    parser.add_argument('--hold-markers',action='store_true')
    a=parser.parse_args()
    for sku in ('black','briar'):
        solve(a.folder,sku,a.hold_out,a.rounds,a.hold_markers)


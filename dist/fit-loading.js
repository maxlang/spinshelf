// One recovery pass for missing primary leather maps. finishIron skips loaded
// slots. The front and grain are dependent on the profile and can't load first.
export async function loadMaterials(model,signal,load,showRetry){
  const ready=()=>Boolean(model.textures[0]&&model.textures[2]);
  if(signal.aborted)return false;
  await load(null);
  if(signal.aborted)return false;
  if(ready())return true;
  showRetry();
  const slots=model.textures[0]?[]:[0,3,4];
  if(!model.textures[2])slots.push(2);
  // The original pass already waited for the remaining photographs. Try
  // again without discarding the current pose or touching a newly selected boot.
  await load(slots);
  return !signal.aborted&&ready();
}

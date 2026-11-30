// The photo panels retain their own materials when static scenery is batched.
export function hitDrinkMenu(raycaster,objects){
 const hit=raycaster.intersectObjects(objects,true).find(h=>!h.object.material?.transparent);
 return !!hit&&hit.distance<=8&&hit.object.name==='native-4k-menu-panel';
}

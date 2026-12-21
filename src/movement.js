export function canOccupy(x,z,colliders,bounds,radius=.22,height=0){
 if(x>=bounds.x||z>=bounds.z||x<=(bounds.minX??-bounds.x)||z<=(bounds.minZ??-bounds.z))return false;
 return !colliders.some(c=>(c.height??Infinity)>height&&x>c.minX-radius&&x<c.maxX+radius&&z>c.minZ-radius&&z<c.maxZ+radius);
}

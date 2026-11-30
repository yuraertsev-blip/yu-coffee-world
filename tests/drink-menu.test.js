import test from 'node:test';
import assert from 'node:assert/strict';
import {DRINKS,findDrinks} from '../src/drink-catalog.js';
import {hitDrinkMenu} from '../src/drink-menu-hit.js';
import {Raycaster,Vector3,Mesh,PlaneGeometry,MeshBasicMaterial} from 'three';
test('menu search respects categories and Russian spelling; sizes preserve photographed prices',()=>{
 assert.equal(DRINKS.length,39);assert.equal(new Set(DRINKS.map(d=>d.id)).size,39);
 assert.equal(findDrinks(' СОЛЕНАЯ  карамель ','special')[0].id,'caramel');
 assert.equal(findDrinks('латте','tea').length,0);assert.equal(findDrinks('','cold').length,9);
 assert.deepEqual(DRINKS.find(d=>d.id==='cappuccino').sizes,[{volume:250,price:190},{volume:350,price:280},{volume:500,price:350}]);
});
test('menu photo is clickable, but cannot be clicked through a wall or from far away',()=>{
 const panel=new Mesh(new PlaneGeometry(.775,1.075),new MeshBasicMaterial());panel.name='native-4k-menu-panel';panel.position.set(0,2.32,-4.313);panel.updateMatrixWorld();
 const ray=new Raycaster(new Vector3(0,2.32,0),new Vector3(0,0,-1));assert.equal(hitDrinkMenu(ray,[panel]),true);
 const wall=panel.clone();wall.name='wall';wall.position.z=-2;wall.updateMatrixWorld();assert.equal(hitDrinkMenu(ray,[panel,wall]),false);
 ray.ray.origin.z=5;assert.equal(hitDrinkMenu(ray,[panel]),false);ray.ray.origin.set(2,2.32,0);assert.equal(hitDrinkMenu(ray,[panel]),false);
});

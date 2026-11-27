'use strict';

function drawPortrait(ctx,x,y,expression,age,intensity,reduced) {
  const happy=expression>0, sad=expression<0;
  const decay=reduced ? 0 : Math.max(0,1-age/.7);
  const color=happy ? '#ff8273' : sad ? '#83e0b2' : '#f1cf88';
  const circle=(x,y,r,color)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();};
  const path=(commands,fill,stroke,width=1.8)=>{
    ctx.beginPath();
    for(const [method,...args] of commands) ctx[method](...args);
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();}
  };
  ctx.save();
  ctx.translate(x+Math.sin(age*42)*decay*(2+intensity*3),y);
  ctx.rotate(Math.sin(age*31)*decay*.09);
  circle(0,0,41,color);
  circle(0,0,38,'#262924');
  ctx.beginPath();ctx.arc(0,0,37,0,Math.PI*2);ctx.clip();
  path([['moveTo',-37,35],['quadraticCurveTo',-34,25,-12,22],['lineTo',12,22],['quadraticCurveTo',34,25,37,35],['lineTo',37,45],['lineTo',-37,45]],'#4c5858');
  path([['moveTo',-13,21],['lineTo',0,42],['lineTo',13,21]],'#f5eddb');
  path([['moveTo',-4,31],['lineTo',0,27],['lineTo',4,31],['lineTo',3,43],['lineTo',-3,43]],'#b45144');
  circle(-20,4,6,'#d99e77');circle(20,4,6,'#d99e77');
  path([['moveTo',-19,-19],['quadraticCurveTo',0,-29,20,-16],['lineTo',20,7],['quadraticCurveTo',18,20,0,25],['quadraticCurveTo',-17,21,-20,8],['closePath']],'#f0bd92','#332620');
  path([['moveTo',-22,3],['quadraticCurveTo',-30,-20,-17,-29],['lineTo',-23,-32],['quadraticCurveTo',-13,-34,-8,-32],['lineTo',0,-38],['lineTo',4,-34],['quadraticCurveTo',24,-37,25,-19],['quadraticCurveTo',24,-7,21,1],['lineTo',17,-13],['quadraticCurveTo',4,-8,-8,-17],['quadraticCurveTo',-14,-10,-19,-9],['closePath']],'#202326');
  path([['moveTo',-18,-23],['quadraticCurveTo',-7,-33,8,-31],['quadraticCurveTo',-3,-27,-7,-22]],null,'#65706e',2.2);
  path([['moveTo',-14,-5],['quadraticCurveTo',-9,happy?-11:sad?-4:-8,-5,sad?-4:-7]],null,'#342521',2.2);
  path([['moveTo',5,sad?-4:-7],['quadraticCurveTo',10,happy?-11:sad?-4:-8,15,-5]],null,'#342521',2.2);
  if(happy){
    for(const i of [-10,10]) path([['moveTo',i-3,2],['quadraticCurveTo',i,-2,i+3,2]],null,'#382923',2);
    path([['moveTo',-9,11],['quadraticCurveTo',1,15,10,10],['quadraticCurveTo',3,23,-6,17],['closePath']],'#6d332d','#382923');
    path([['moveTo',-6,12],['quadraticCurveTo',2,15,8,12],['quadraticCurveTo',4,17,-4,16],['closePath']],'#fff5db');
  }else{
    circle(-10,2,1.8,'#382923');circle(10,2,1.8,'#382923');
    path([['moveTo',-6,15],['quadraticCurveTo',1,sad?11:15,7,15]],null,'#633a32',2);
  }
  path([['moveTo',0,2],['lineTo',-2,8],['lineTo',2,8]],null,'#b77759',1.5);
  ctx.restore();
}

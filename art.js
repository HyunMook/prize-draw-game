const DesertArt = (() => {
  const ink='#353041';
  // Bake eight wheel/pedal poses once. All coordinates here are relative to the axle line.
  const sprites=new Map();
  const tau=Math.PI*2;
  function detailedBody(c,kind,pose) {
    const angle=pose*tau/8;
    function line(x,y,u,v,color,width) {
      c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=width;c.stroke();
    }
    function disc(x,y,r,color) {
      c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
    }
    function shape(points,color) {
      c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
      c.closePath();c.fillStyle=color;c.fill();c.strokeStyle=ink;c.lineWidth=.85;c.stroke();
    }
    function wheel(x,y,r) {
      disc(x,y,r,ink);disc(x,y,r*.72,'#f6dfab');
      for(let i=0;i<3;i++){
        const a=angle+i*tau/3;
        line(x,y,x+Math.cos(a)*r*.65,y+Math.sin(a)*r*.65,'#797780',.6);
      }
      disc(x,y,.75,ink);
    }
    c.lineCap='round';c.lineJoin='round';
    if(kind===0){
      // Three-quarter view: roof, side panel and front grille catch different light.
      shape([[-19,-11],[-15,-13],[-10,-19],[4,-20],[10,-14],[16,-13],[19,-10],[18,-4],[-18,-4]],'#a54243');
      shape([[-16,-12],[-10,-18],[2,-19],[7,-13]],'#79bac4');
      line(-6,-18,-7,-13,ink,1.2);
      shape([[3,-18],[6,-18],[11,-13],[8,-13]],'#416879');
      shape([[-19,-11],[7,-12],[17,-10],[15,-5],[-18,-5]],'#ef7956');
      shape([[7,-12],[11,-14],[18,-12],[19,-10],[15,-9]],'#ffbc83');
      line(-17,-10,4,-11,'#ffd2a1',1);
      line(1,-10,1,-6,'#ae4942',.75);
      line(12,-6,18,-7,ink,1.3);
      disc(17,-9,1.4,'#fff0a0');wheel(-11,-4,3.7);wheel(10,-4,3.9);
    }else if(kind===1){
      wheel(-11,-4,3.8);wheel(11,-4,3.8);
      shape([[-15,-8],[-12,-12],[-5,-12],[0,-6],[5,-6],[7,-15],[10,-14],[9,-5],[5,-3],[-6,-4],[-8,-8]],'#39a99d');
      line(-13,-10,-7,-11,'#a7f2d1',1.4);line(9,-14,11,-5,ink,1.3);
      line(6,-15,11,-15,ink,1.3);disc(11,-14,1.3,'#ffdf94');
      shape([[-8,-14],[-6,-20],[-2,-20],[1,-13],[-4,-11]],'#e27647');
      line(-5,-12,0,-11,'#353953',2.5);line(0,-11,1,-6,'#353953',2);
      line(-2,-17,2,-14,'#ffc399',1.5);line(2,-14,7,-15,'#ffc399',1.4);
      disc(-4,-22,3,'#ffbd91');shape([[-8,-22],[-7,-25],[-3,-26],[0,-24],[1,-22]],'#ffcf53');
    }else if(kind===2){
      wheel(-6,-3,2.7);wheel(10,-3,2.7);
      line(-12,-19,-7,-6,ink,2);line(-7,-6,11,-6,'#52657b',2);
      shape([[-12,-16],[10,-17],[15,-19],[12,-10],[-6,-8]],'#6595ab');
      shape([[-12,-16],[-8,-19],[15,-20],[10,-16]],'#cceaf1');
      shape([[10,-16],[15,-20],[12,-10],[7,-9]],'#486881');
      for(let x=-7;x<9;x+=4)line(x,-15,x+1,-10,'#b8deea',.9);
      line(-9,-12,8,-13,'#b8deea',1);line(-16,-21,-12,-20,'#dc7453',2.4);
      shape([[-6,-17],[-7,-21],[-2,-22],[0,-17]],'#ffc04e');
    }else if(kind===3){
      // Offset rear wheels, low saddle and a direct-drive oversized front wheel.
      wheel(-10,-5,2.6);wheel(7,-5.3,5.3);
      line(-11,-4,-12,-18,ink,.7);
      shape([[-12,-18],[-18,-17],[-12,-14]],'#ef5a40');
      line(-7,-4,3,-8,'#b84f22',2.1);line(3,-8,7,-5,'#ffab26',2);
      line(7,-5,4,-13,ink,1.2);line(2,-13,5,-13,'#6d4c3e',1.6);
      line(-6,-9,-2,-9,ink,2);
      shape([[-6,-15],[-3,-15],[-2,-10],[-7,-10]],'#45aa9a');
      disc(-4,-17,2.8,'#f3ba82');disc(-2,-17,.45,ink);
      shape([[-7,-18],[-7,-20],[-5,-21],[-2,-21],[0,-18]],'#ffd151');
      line(-3,-14,1,-12,'#edaf7a',1.3);line(1,-12,3,-13,'#edaf7a',1.1);
      const px=7+2*Math.cos(angle),py=-5.3+2*Math.sin(angle);
      line(-4,-10,1,-9,'#525579',2.2);line(1,-9,px-1,py,'#d19b71',1.4);
      line(px-1,py,px+1,py,ink,1.3);wheel(-7.5,-3.4,3.4);
    }else{
      // High curved canopy, open front with baby's face, and crossed folding struts.
      line(-14,-16,-11,-16,ink,1.7);line(-11,-16,-8,-9,ink,1.3);
      line(-9,-3,7,-11,'#656378',1.5);line(8,-3,-7,-11,'#656378',1.5);
      wheel(-9,-2.8,2.8);wheel(8,-2.5,2.5);
      disc(-1,-13,2.9,ink);disc(-.9,-13,2.4,'#ffd3a2');disc(.1,-13.6,.4,ink);
      disc(1.2,-12.4,.7,'#ed976c');
      shape([[-9,-12],[-5,-12],[1,-11],[6,-12],[10,-13],[9,-8],[6,-6],[-5,-6],[-8,-8]],'#d86e91');
      line(-6,-10,7,-10,'#ffd4ce',1);
      c.beginPath();c.moveTo(-10,-12);c.quadraticCurveTo(-12,-24,0,-22);
      c.quadraticCurveTo(3,-22,5,-19);c.lineTo(-6,-12);c.closePath();
      c.fillStyle='#e993ae';c.fill();c.strokeStyle=ink;c.lineWidth=1;c.stroke();
      line(-8,-13,-4,-20,'#b85d85',.8);line(-6,-12,5,-19,'#fff0d7',1.2);
    }
  }
  // Give the trike's rider and wheels more room on screen than its collision footprint.
  const widths = DustRace.vehicleWidths.map((width, kind) => kind === 3 ? 32 : width);
  function sprite(c,k,x,y,width=widths[k],pose=0) {
    const frame=(Math.floor(pose)%8+8)%8,key=k*8+frame;
    let tile=sprites.get(key);
    if(!tile){
      const canvas=document.createElement('canvas');
      canvas.width=192;canvas.height=144;
      const brush=canvas.getContext('2d');
      brush.scale(4,4);brush.translate(24,32);
      detailedBody(brush,k,frame);
      // Measure painted pixels so transparent margins never change the size ratio.
      const pixels=brush.getImageData(0,0,192,144).data;
      let left=192,right=0,upper=144,lower=0;
      for(let row=0;row<144;row++)for(let col=0;col<192;col++){
        if(pixels[(row*192+col)*4+3]){
          left=Math.min(left,col);right=Math.max(right,col);
          upper=Math.min(upper,row);lower=Math.max(lower,row);
        }
      }
      tile={canvas,left,upper,w:right-left+1,h:lower-upper+1};
      sprites.set(key,tile);
    }
    const height=width*tile.h/tile.w;
    c.save();c.imageSmoothingEnabled=true;
    c.drawImage(tile.canvas,tile.left,tile.upper,tile.w,tile.h,x-width/2,y-height,width,height);
    c.restore();
    return height;
  }
  function landscape(c,w,h,cam) {
    const rect=(x,y,a,b,col)=>{c.fillStyle=col;c.fillRect(x,y,a,b);};
    const poly=(points,col)=>{c.fillStyle=col;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();};
    const sky=c.createLinearGradient(0,0,0,93);
    sky.addColorStop(0,'#547aaf');sky.addColorStop(.54,'#e7a19d');sky.addColorStop(1,'#ffe2a2');
    rect(0,0,w,h,sky);
    const sunX=w*.74-cam*.018;
    for(let row=-17;row<=17;row++){
      if(row>6 && row%4===0)continue;
      const span=Math.floor(Math.sqrt(17*17-row*row));
      rect(sunX-span,33+row,span*2,1,row<2?'#fff4bc':'#ffc684');
    }
    function repeat(period,parallax,paint) {
      const shift=((cam*parallax%period)+period)%period;
      for(let x=-shift-period;x<w+period;x+=period)paint(x);
    }
    repeat(153,.1,x=>{rect(x+41,23,39,4,'#d7eeee');rect(x+48,19,20,5,'#f6f3d9');rect(x+53,16,10,4,'#f6f3d9');rect(x+114,37,21,3,'#eef1d9');});
    repeat(206,.32,x=>{
      poly([[x,82],[x,63],[x+20,58],[x+31,48],[x+51,48],[x+56,37],[x+79,37],[x+86,48],[x+101,51],[x+112,65],[x+131,62],[x+154,46],[x+169,46],[x+182,59],[x+206,64],[x+206,82]],'#d2ada0');
    });
    repeat(254,.72,x=>{
      poly([[x,91],[x,81],[x+22,76],[x+36,66],[x+44,64],[x+48,52],[x+54,52],[x+57,40],[x+89,40],[x+92,48],[x+99,50],[x+104,69],[x+123,77],[x+138,79],[x+152,70],[x+161,59],[x+180,59],[x+184,67],[x+197,72],[x+211,82],[x+254,85],[x+254,91]],'#ba775b');
      poly([[x+56,43],[x+86,43],[x+83,49],[x+64,49],[x+61,61],[x+53,64]],'#dd9a73');
      poly([[x+57,40],[x+67,40],[x+64,58],[x+57,69],[x+40,76],[x+52,59]],'#f2b074');
      poly([[x+85,42],[x+91,49],[x+102,68],[x+119,76],[x+87,70],[x+77,61]],'#99566a');
      poly([[x+157,63],[x+170,61],[x+164,76],[x+144,82]],'#d99570');
      rect(x+63,53,12,3,'#d58b64');rect(x+159,63,17,3,'#de9b72');rect(x+46,70,24,2,'#d18b68');
    });
    rect(0,84,w,16,'#e8be82');rect(0,91,w,5,'#f1cd93');
    function cactus(x,y,s){rect(x,y-13*s,3*s,13*s,'#477866');rect(x-4*s,y-8*s,4*s,2*s,'#477866');rect(x-4*s,y-11*s,2*s,4*s,'#477866');rect(x+3*s,y-7*s,4*s,2*s,'#477866');rect(x+5*s,y-10*s,2*s,4*s,'#477866');rect(x,y-12*s,s,10*s,'#6d9974');}
    repeat(135,1.4,x=>{cactus(x+39,91,1);rect(x+81,87,6,2,'#ba996d');rect(x+101,93,11,1,'#aa8e6a');});
    const asphalt=c.createLinearGradient(0,99,0,182);
    asphalt.addColorStop(0,'#494956');asphalt.addColorStop(.45,'#666572');asphalt.addColorStop(1,'#514e60');
    rect(0,99,w,86,asphalt);
    repeat(83,5,x=>{
      rect(x+7,132,15,1,'#595765');rect(x+52,156,10,1,'#575563');
      rect(x+55,157,14,1,'#595765');rect(x+33,108,2,1,'#87818b');
    });
    repeat(27,5,x=>{rect(x,96,14,3,'#d9815d');rect(x+14,96,13,3,'#f8dfae');rect(x,181,14,4,'#e28a65');rect(x+14,181,13,4,'#f9e3b4');});
    repeat(48,5,x=>{for(let j=0;j<3;j++)rect(x+(j%2)*9,120+j*20,18,1,'#a5a1aa');rect(x+5,111,6,1,'#797988');rect(x+23,174,4,1,'#625f70');});
    rect(0,185,w,h-185,'#e4b075');
    repeat(86,8,x=>{rect(x+9,192,11,2,'#bd8c65');rect(x+40,188,5,2,'#f1ce97');rect(x+62,197,9,2,'#c78f62');});
  }
  return {sprite,landscape,widths};
})();

import test from 'node:test';
import fs from 'node:fs';
import zlib from 'node:zlib';
import assert from 'node:assert/strict';

// Decode non-interlaced 8-bit RGB/RGBA PNG files without extra dependencies.
function decode(buf) {
  assert.equal(buf.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  let width,height,channels,depth,interlace;
  const chunks=[];
  for(let p=8;p<buf.length;){
    const len=buf.readUInt32BE(p), type=buf.toString('ascii',p+4,p+8);
    const data=buf.subarray(p+8,p+8+len);
    if(type==='IHDR'){width=data.readUInt32BE(0);height=data.readUInt32BE(4);depth=data[8];channels=data[9]===2?3:data[9]===6?4:0;interlace=data[12];}
    if(type==='IDAT')chunks.push(data);
    p+=12+len;
  }
  assert.equal(depth,8);assert.ok(channels);assert.equal(interlace,0);
  const raw=zlib.inflateSync(Buffer.concat(chunks)),stride=width*channels;
  const out=Buffer.alloc(height*stride);
  for(let y=0;y<height;y++){
    const f=raw[y*(stride+1)];
    for(let x=0;x<stride;x++){
      const i=y*stride+x,v=raw[y*(stride+1)+1+x];
      const a=x>=channels?out[i-channels]:0,b=y?out[i-stride]:0,c=y&&x>=channels?out[i-stride-channels]:0;
      let predictor=0;
      if(f===1)predictor=a;
      else if(f===2)predictor=b;
      else if(f===3)predictor=Math.floor((a+b)/2);
      else if(f===4){const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);predictor=pa<=pb&&pa<=pc?a:pb<=pc?b:c;}
      else assert.equal(f,0);
      out[i]=(v+predictor)&255;
    }
  }
  return {width,height,pixel:(x,y)=>Array.from(out.subarray((y*width+x)*channels,(y*width+x+1)*channels))};
}
function checkWhite(buf){
 const im=decode(buf);
 assert.equal(im.width,320);assert.equal(im.height,320);
 for(const [x,y] of [[0,0],[319,0],[0,319],[319,319],[10,160],[310,160],[20,240],[160,310]]){
   const p=im.pixel(x,y);
   assert.ok(p[0]>=250&&p[1]>=250&&p[2]>=250, 'Header portrait background must be white at '+x+','+y+': '+p.join(','));
   if(p.length===4)assert.equal(p[3],255);
 }
 return im;
}

test('LIME header portrait has a white background at its original size', () => {
  const file = new URL('../assets/img/rosie-portrait.png', import.meta.url);
  checkWhite(fs.readFileSync(file));
});

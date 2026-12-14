import fs from 'fs';
function pngToIco(pngPaths, outPath){
  const images = pngPaths.map(p=>({buf:fs.readFileSync(p)}));
  function pngSize(buf){ return {w:buf.readUInt32BE(16), h:buf.readUInt32BE(20)}; }
  const entries = images.map(img=>{ const s=pngSize(img.buf); return {w:s.w>=256?0:s.w,h:s.h>=256?0:s.h,size:img.buf.length,buf:img.buf}; });
  const headerSize = 6 + 16*entries.length;
  let offset = headerSize;
  const parts = [];
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0,0); header.writeUInt16LE(1,2); header.writeUInt16LE(entries.length,4);
  parts.push(header);
  for(const e of entries){
    const ent = Buffer.alloc(16);
    ent.writeUInt8(e.w,0); ent.writeUInt8(e.h,1); ent.writeUInt8(0,2); ent.writeUInt8(0,3);
    ent.writeUInt16LE(1,4); ent.writeUInt16LE(32,6); ent.writeUInt32LE(e.size,8); ent.writeUInt32LE(offset,12);
    parts.push(ent); offset += e.size;
  }
  for(const e of entries) parts.push(e.buf);
  fs.writeFileSync(outPath, Buffer.concat(parts));
  console.log('ico bytes', fs.statSync(outPath).size);
}
pngToIco([
  'C:/Users/Tower/vm-forge/src-tauri/icons/128x128.png',
  'C:/Users/Tower/vm-forge/src-tauri/icons/32x32.png'
], 'C:/Users/Tower/vm-forge/src-tauri/icons/icon.ico');

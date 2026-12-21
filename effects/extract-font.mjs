// The local app permits same-origin font files only.
import {readFileSync,writeFileSync} from 'node:fs';
const file='rowforge/static/grid.css';
const css=readFileSync(file,'utf8').replace(/url\(data:font\/woff2;[^,]*base64,([^)]+)\)/g,(_,data)=>{
  writeFileSync('rowforge/static/grid-icons.woff2',Buffer.from(data,'base64'));
  return 'url(grid-icons.woff2)';
});
writeFileSync(file,css);

// Strict, bounded CSV input. Never interpolate file content into HTML.
export function parseCSV(text){
  if(text.includes("\0"))throw Error("Use a UTF-8 CSV with no null bytes.");
  text=text.replace(/^\uFEFF/,"");
  const rows=[];
  let row=[],value="",quoted=false,closed=false,cells=0;
  function finish(){
    if(++cells>250000 || row.length>=200)throw Error("Limit the file to 200 columns and 250,000 cells.");
    row.push(value); value=""; closed=false;
  }
  for(let i=0;i<=text.length;i++){
    const ch=text[i];
    if(quoted){
      if(ch===undefined)throw Error("A quoted field is missing its closing quote.");
      if(ch!=='"')value+=ch;
      else if(text[i+1]==='"'){value+='"';i++}
      else {quoted=false;closed=true}
    }else if(ch===undefined || ch==="\n" || ch==="\r"){
      if(row.length || value || closed){
        finish();
        if(rows.length>=50001)throw Error("Limit the file to 50,000 data rows.");
        if(rows.length && rows[0].length!==row.length)throw Error("Column count differs at record "+(rows.length+1)+".");
        rows.push(row);row=[];
      }
      if(ch==="\r" && text[i+1]==="\n")i++;
    }else if(ch===",")finish();
    else if(closed)throw Error("Unexpected character after a quoted field.");
    else if(ch==='"'){
      if(value)throw Error("Unexpected quote inside a field.");
      quoted=true;
    }else value+=ch;
  }
  if(rows.length<2)throw Error("Include a header row and at least one contact.");
  return rows;
}

export function validate(rows,column){
  const seen=new Set(),valid=[rows[0]];
  let invalid=0,duplicate=0;
  for(const row of rows.slice(1)){
    const address=row[column].trim().toLowerCase();
    if(!/^[a-z0-9][^@\s]*@[^@\s]+\.[^@\s]+$/i.test(address))invalid++;
    else if(seen.has(address))duplicate++;
    else{
      seen.add(address);
      const copy=row.slice();copy[column]=row[column].trim();valid.push(copy);
    }
  }
  return {valid,invalid,duplicate};
}

export function encodeCSV(rows){
  return rows.map(row=>row.map(value=>{
    const safe=/^(?:[\t\r\n]|\s*[=+@\-＝＋＠－])/u.test(value)?"'"+value:value;
    return '"'+safe.replaceAll('"','""')+'"';
  }).join(",")).join("\r\n");
}

if(typeof document!=="undefined"){
  const panel=document.querySelector("#file-tool");
  const file=panel.querySelector('input'),column=panel.querySelector('select');
  const summary=panel.querySelector('output'),save=panel.querySelector('.export-file');
  const activity=panel.querySelector('small'),key="rowforge.downloads.v1";
  let rows,result,revision=0;
  function count(increment=0){
    try{
      const n=Number(localStorage.getItem(key)||0)+increment;
      if(increment)localStorage.setItem(key,String(n));
      activity.textContent=n+" file downloads started on this browser";
    }catch{activity.textContent="Local counting unavailable"}
  }
  count();
  function reset(){
    revision++;rows=result=null;column.replaceChildren();
    save.disabled=column.disabled=true;summary.textContent="";
  }
  function update(){
    result=validate(rows,Number(column.value));
    const n=result.valid.length-1;
    summary.textContent=n+" ready · "+result.invalid+" invalid · "+result.duplicate+" duplicates";
    save.disabled=!n;
  }
  file.onchange=async()=>{
    reset();
    const id=revision,f=file.files[0];
    if(!f)return;
    try{
      if(f.size>5000000)throw Error("Choose a CSV smaller than 5 MB.");
      const buffer=await f.arrayBuffer();
      if(id!==revision)return;
      rows=parseCSV(new TextDecoder("utf-8",{fatal:true}).decode(buffer));
      rows[0].forEach((v,i)=>column.add(new Option((i+1)+". "+v.slice(0,60),String(i))));
      column.selectedIndex=Math.max(0,rows[0].findIndex(v=>/^e[-_ ]?mail([_ ]?address)?$/i.test(v.trim())));
      column.disabled=false;
      update();
    }catch(e){
      if(id===revision)summary.textContent=e instanceof TypeError?"Save the CSV as UTF-8 and try again.":e.message;
    }
  };
  column.onchange=update;
  save.onclick=()=>{
    if(!result||result.valid.length<2)return;
    const link=document.createElement("a");
    link.href=URL.createObjectURL(new Blob([encodeCSV(result.valid)],{type:"text/csv;charset=utf-8"}));
    link.download="rowforge-clean.csv";link.click();count(1);
    setTimeout(()=>URL.revokeObjectURL(link.href),3000);
  };
  panel.querySelector('.clear-file').onclick=()=>{reset();file.value="";file.focus()};
  panel.querySelector('.reset-usage').onclick=()=>{try{localStorage.removeItem(key)}catch{}count()};
}

const $ = id => document.getElementById(id);
const sampleRows = Array.from(document.querySelectorAll(".sheet tbody tr"));
const preview = $("preview-toggle");
const emails = sampleRows.map((row,index)=>{
  const field = document.createElement("input");
  field.type="email";
  field.required=true;
  field.maxLength=254;
  field.autocomplete="off";
  field.defaultValue=row.cells[2].textContent;
  field.setAttribute("aria-label","Email in sample row "+(index+1));
  field.addEventListener("input",validateSample);
  row.cells[2].replaceChildren(field);
  return field;
});
const markers=sampleRows.map((row,i)=>{
  const mark=document.createElement("span");
  document.querySelector(".row-map").append(mark);
  return mark;
});
function validateSample(){
 const seen=new Set();
 const clean=preview.getAttribute("aria-pressed")==="true";
 let ready=0;
 sampleRows.forEach((row,index)=>{
  const field=emails[index], value=field.value.trim().toLowerCase();
  const issue=!field.validity.valid || !/^[a-z0-9][^@\s]*@[^@\s]+\.[^@\s]+$/i.test(value)?"Invalid email":seen.has(value)?"Duplicate":"Valid";
  if(issue==="Valid"){seen.add(value);ready++}
  row.dataset.result=issue;
  markers[index].dataset.result=issue;
  markers[index].textContent="0"+(index+1)+"  "+issue;
  row.lastElementChild.textContent=issue;
  field.readOnly=clean;
  row.hidden=clean && issue!=="Valid";
 });
 preview.textContent=clean?"Edit all rows":"Preview clean rows";
 $("preview-count").textContent="Sample file · "+ready+" of "+sampleRows.length+" rows ready to import";
 $("save-sample").disabled=!ready;
}
preview.onclick=()=>{
 preview.setAttribute("aria-pressed",String(preview.getAttribute("aria-pressed")!=="true"));
 validateSample();
};
$("restore").onclick=()=>{
 emails.forEach(field=>field.value=field.defaultValue);
 preview.setAttribute("aria-pressed","false");
 validateSample();
};
$("save-sample").onclick=()=>{
 const csv=["Name,Email,City"];
 sampleRows.forEach((row,i)=>{
  if(row.dataset.result==="Valid")csv.push([row.cells[1].textContent,emails[i].value.trim(),row.cells[3].textContent].map(v=>'"'+v.replaceAll('"','""')+'"').join(","));
 });
 const link=document.createElement("a");
 link.href=URL.createObjectURL(new Blob([csv.join("\r\n")],{type:"text/csv"}));
 link.download="contacts-clean.csv";
 link.click();
 setTimeout(()=>URL.revokeObjectURL(link.href),3000);
};
validateSample();
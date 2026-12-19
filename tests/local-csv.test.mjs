import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=readFileSync('rowforge/static/local-csv.js','utf8');
const {parseCSV,validate,encodeCSV}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
test('quoted commas, escaped quotes, multiline, BOM and CRLF',()=>{
 const data=parseCSV('\uFEFFName,Email\r\n"Mia, ""T""\nChen",m@example.com\r\n');
 assert.equal(data[1][0],'Mia, "T"\nChen');
 assert.deepEqual(parseCSV(encodeCSV(data)),data);
});
test('refuses ragged files and incomplete quotes',()=>{
 for(const s of ['a,b\nx','a\n"bad','a\n"a"b','a\n\0'])assert.throws(()=>parseCSV(s));
});
test('keeps the first valid address and quotes spreadsheet formulas',()=>{
 const result=validate(parseCSV('Name,Email\n=1+2,A@example.com\nb,a@example.com\nc,bad'),1);
 assert.equal(result.duplicate,1);assert.equal(result.invalid,1);
 assert.equal(parseCSV(encodeCSV(result.valid))[1][0],"'=1+2");
});

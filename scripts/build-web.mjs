import {cp,mkdir,rm} from 'node:fs/promises';
const root=new URL('../',import.meta.url),out=new URL('www/',root);
await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});
for(const entry of ['src','styles','assets','vendor','index.html','privacy.html','favicon.ico'])await cp(new URL(entry,root),new URL(entry,out),{recursive:true});
console.log('Offline web assets copied to www/');

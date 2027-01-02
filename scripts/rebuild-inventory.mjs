// Only tracked paths. The DOM and the mathematical text are never rewritten.
import {execFileSync} from 'node:child_process';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:128*1024*1024});
const base='da512d5c46e6b356a5d49966cd55363f5a38aebf';
const live='807a0b3d8596bc7ad974fcc00e825b61516848ef';
const head=git('rev-parse','HEAD').trim();
for(const args of [['status','-s'],['branch','-a'],['diff','--stat',base+'..HEAD']]){
  console.log('git',...args,'\n'+git(...args).trim());
}
for(const ref of [base,live,head]){
 const paths=git('ls-tree','-rz','--name-only',ref).split('\0').filter(Boolean);
 const html=paths.filter(p=>p.toLowerCase().endsWith('.html'));
 const byFolder={};
 for(const file of html){
   const section=file.includes('/')?file.split('/')[0]:'(корень)';
   byFolder[section]=(byFolder[section]||0)+1;
 }
 console.log('HTML_COUNTS '+JSON.stringify({ref,total:html.length,byFolder}));
 if(ref===head){
   console.log('CI_FILE_COUNT',paths.filter(p=>/^\.github\/workflows\/.*\.ya?ml$/.test(p)).length);
   console.log('BASIC_FRACTIONS',paths.filter(p=>p.includes('oge-basics/fraction-')&&p.endsWith('.html')).join(' '));
   console.log('PILOT_TESTS',paths.filter(p=>/^tools\/[^/]*(?:profile.*19|numbers-|workshop19|profile-.*two|oge-book-exam|task6-|oge-fractions-|profile-.*route|bridge-registry)/.test(p)).join(' '));
 }
}

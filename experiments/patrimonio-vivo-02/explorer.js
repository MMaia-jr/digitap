'use strict';
const $=id=>document.getElementById(id);
const cards=[...document.querySelectorAll('#records article')];
function filter(){const q=$('search').value.toLocaleLowerCase('pt-BR'),k=$('kind').value,r=$('region').value;let n=0;for(const c of cards){c.hidden=!!((q&&!c.dataset.search.includes(q))||(k&&c.dataset.kind!==k)||(r&&c.dataset.region!==r));if(!c.hidden)n++;}$('count').textContent=`${n} registros visíveis`;
}
for(const id of ['search','kind','region'])$(id).addEventListener('input',filter);
$('reset').onclick=()=>{for(const id of ['search','kind','region'])$(id).value='';filter();};
function hash(){const id=decodeURIComponent(location.hash.slice(1));if(!id)return;const target=document.getElementById(id);if(target){$('reset').click();target.tabIndex=-1;target.focus();target.scrollIntoView({block:'center'});}}
addEventListener('hashchange',hash);filter();hash();

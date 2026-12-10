(function(){
const form=document.getElementById('city-search'), results=document.getElementById('city-results'), status=document.getElementById('search-status');
let generation=0;
form.addEventListener('submit',async e=>{
e.preventDefault();const id=++generation;results.replaceChildren();const q=form.elements.city.value.trim();if(!q)return;
status.textContent='Searching…';
try{
const zip=/^\d{5}$/.test(q);
const url=zip?'https://api.zippopotam.us/us/'+q:'https://geocoding-api.open-meteo.com/v1/search?name='+encodeURIComponent(q)+'&count=8&language=en&format=json';
const response=await fetch(url,{signal:AbortSignal.timeout(10000)});
if(id!==generation)return;
if(response.status===404){status.textContent='No matching locations.';return;}
if(!response.ok)throw Error('Search unavailable');
const data=await response.json();if(id!==generation)return;
const places=zip?(data.places||[]).map(p=>({name:p['place name'],admin1:p.state,country:'United States',latitude:Number(p.latitude),longitude:Number(p.longitude)})):(data.results||[]);
const valid=places.filter(p=>Number.isFinite(p.latitude)&&Math.abs(p.latitude)<=90&&Number.isFinite(p.longitude)&&Math.abs(p.longitude)<=180);
status.textContent=valid.length?'Select a matching location.':'No matching locations.';
for(const p of valid){const b=document.createElement('button');b.type='button';b.className='tag';b.textContent=[p.name,p.admin1,p.country].filter(Boolean).join(', ');b.addEventListener('click',()=>{if(!window.traceSelectArea){status.textContent='Map unavailable.';return;}window.traceSelectArea(p.latitude,p.longitude,b.textContent);results.replaceChildren();const coverage=window.TraceCoverage?window.TraceCoverage.resolveCoverage(p.latitude,p.longitude):null;status.textContent=coverage?`Location selected. ${coverage.message}`:'Location selected. Incident coverage is not verified.';});results.append(b);}
}catch(err){if(id===generation)status.textContent='Location search unavailable. Try again or use the map.';}
});
})();

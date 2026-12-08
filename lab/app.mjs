import {buildResearchView,buildPredictiveView,summarizeCalibration,LABELS} from './view-model.mjs';
const el=id=>document.getElementById(id);
const panel=el('panel'),status=el('status');
const state={section:'population',view:null,predictions:null,validation:null};
const num=(v,d=3)=>Number.isFinite(v)?v.toFixed(d):'Unavailable';
const pct=v=>num(v*100,1)+'%';
const exp=v=>Number.isFinite(v)?v.toExponential(3):'Unavailable';
const interval=(s,f=num)=>f(s.lower95)+' – '+f(s.upper95);
const modelSource='<p class="small"><a href="https://doi.org/10.1186/s40360-022-00552-y">Hirai et al. (2022)</a> · <a href="https://doi.org/10.1186/s40780-015-0023-6">Komatsu et al. (2015)</a></p>';
const heading=(title,description)=>'<div class="section-heading"><h2 id="section-title">'+title+'</h2><p>'+description+'</p></div>';
const metric=(label,value,detail='')=>'<div class="metric"><span>'+label+'</span><strong>'+value+'</strong><small>'+detail+'</small></div>';
const table=(caption,headers,rows)=>'<div class="table-wrap" tabindex="0" role="region" aria-label="'+caption+'"><table><caption>'+caption+'</caption><thead><tr>'+headers.map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr><th scope="row">'+r[0]+'</th>'+r.slice(1).map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
function lineFigure({id,title,desc,xLabel,yLabel,series,domainX,domainY,yFormat=v=>num(v,2),xFormat=v=>num(v,0),bands=[]}){
  const W=660,H=300,L=78,R=16,T=14,B=54,px=x=>L+(x-domainX[0])/(domainX[1]-domainX[0])*(W-L-R),py=y=>H-B-(y-domainY[0])/(domainY[1]-domainY[0])*(H-T-B);
  const ticks=(a,b,n)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n);
  const path=(points)=>points.map((p,i)=>(i?'L':'M')+px(p.x).toFixed(2)+' '+py(p.y).toFixed(2)).join(' ');
  const ygrid=ticks(...domainY,4).map(v=>'<line x1="'+L+'" x2="'+(W-R)+'" y1="'+py(v)+'" y2="'+py(v)+'" stroke="#d6e0dd"/><text x="'+(L-9)+'" y="'+(py(v)+4)+'" text-anchor="end">'+yFormat(v)+'</text>').join('');
  const xgrid=ticks(...domainX,4).map(v=>'<text x="'+px(v)+'" y="'+(H-B+19)+'" text-anchor="middle">'+xFormat(v)+'</text>').join('');
  const areas=bands.map(b=>'<path d="'+path(b.upper)+' '+path([...b.lower].reverse()).replace(/^M/,'L')+' Z" fill="'+b.color+'" fill-opacity="'+b.opacity+'"/>').join('');
  const lines=series.map(s=>'<path d="'+path(s.points)+'" fill="none" stroke="'+s.color+'" stroke-width="2.5" '+(s.dash?'stroke-dasharray="7 4"':'')+'/>').join('');
  return '<figure class="figure"><h3>'+title+'</h3><svg viewBox="0 0 '+W+' '+H+'" role="img" aria-labelledby="'+id+'-title '+id+'-desc" xmlns="http://www.w3.org/2000/svg"><title id="'+id+'-title">'+title+'</title><desc id="'+id+'-desc">'+desc+'</desc><g font-family="system-ui,sans-serif" font-size="12" fill="#51656b">'+ygrid+xgrid+'<line x1="'+L+'" x2="'+(W-R)+'" y1="'+(H-B)+'" y2="'+(H-B)+'" stroke="#52666b"/>'+areas+lines+'<text x="'+((L+W-R)/2)+'" y="'+(H-10)+'" text-anchor="middle">'+xLabel+'</text><text transform="translate(16 '+((T+H-B)/2)+') rotate(-90)" text-anchor="middle">'+yLabel+'</text></g></svg><div class="legend">'+series.map(s=>'<span><i class="swatch '+(s.dash?'blue':'')+'" aria-hidden="true"></i>'+s.name+'</span>').join('')+'</div><figcaption>'+desc+'</figcaption></figure>';
}
function population(v){
  const p=v.parameters,s=v.variability;
  return heading('Population PK','Published fixed effects and explicit covariate assumptions.')+
  '<div class="metrics">'+metric('Hirai CL/F',num(p.clOverF,2)+' L/h','Apparent clearance')+metric('V/F',num(p.vOverF,0)+' L','Fixed by publication')+metric('Elimination half-life',num(p.halfLife,1)+' h','Model-derived')+metric('Eta SD',num(s.etaSd,3),'Chosen IIV convention')+'</div>'+
  '<div class="cards"><article class="card"><h3>Hirai · 2022</h3><p>One-compartment, first-order absorption.</p><code class="equation">CL/F = 6.2 × (min(CrCl,120)/60)^0.41 × (1 − 0.24 × AMD)</code><code class="equation">V/F = 6 × weight; ka = 1 h⁻¹</code><p>AMD = 1 for amiodarone present. V/F and ka are fixed assumptions, not independently estimated here.</p></article><article class="card"><h3>Komatsu · 2015</h3><p>Apparent clearance comparison only.</p><code class="equation">CL/F = (1.21 + 0.0532 × CrCl) × (1 + 0.787 × AMD)</code><p>AMD = 1 for amiodarone absent. Intercept is empirical; no dynamic concentration-time model is inferred.</p></article></div>'+
  table('Covariate decomposition',['Factor','Value','Interpretation'],[['Renal factor',num(p.renalFactor),'Hirai CrCl power function'],['Interaction factor',num(p.interactionFactor),'Hirai binary amiodarone term'],['Residual SD',pct(s.residualSd),'Proportional Gaussian error'],['Implied CL/F CV',pct(s.impliedClearanceCV),'Lognormal under chosen interpretation']])+modelSource+'<p class="small muted">Apparent parameters absorb unknown oral F. Neither model is externally validated in this platform.</p>';
}
function comparison(v){
  const rows=v.comparisons,series=[{name:'Hirai 2022',color:'#00675e',points:rows.map(r=>({x:r.crcl,y:r.hirai.clOverF}))},{name:'Komatsu 2015',color:'#355e95',dash:true,points:rows.map(r=>({x:r.crcl,y:r.komatsu.clOverF}))}];
  return heading('Model comparison','Structural sensitivity across five predefined CrCl values; amiodarone status follows the selected fixture.')+
  lineFigure({id:'comparison',title:'Apparent clearance by model',desc:'Five computed covariate points, joined for readability. Differences are not evidence of model superiority.',xLabel:'CrCl (mL/min)',yLabel:'CL/F (L/h)',series,domainX:[15,120],domainY:[0,Math.ceil(Math.max(...series.flatMap(s=>s.points.map(p=>p.y)))/2)*2]})+
  table('Computed structural comparison',['CrCl (mL/min)','Hirai (L/h)','Komatsu (L/h)','Komatsu/Hirai'],rows.map(r=>[r.crcl,num(r.hirai.clOverF),num(r.komatsu.clOverF),num(r.clearanceRatioKomatsuToHirai)]))+
  '<p class="notice">Structural differences are not confidence intervals. Komatsu does not support dynamic concentration-time prediction or Bayesian TDM inference in this platform.</p>'+modelSource;
}
function bayesian(v){
  const r=v.result,a=r.prior.etaSummary,b=r.posterior.etaSummary,series=[{name:'Posterior',color:'#00675e',points:v.posteriorDensity.map(p=>({x:p.x,y:p.posterior}))},{name:'Prior',color:'#355e95',dash:true,points:v.posteriorDensity.map(p=>({x:p.x,y:p.prior}))}];
  const observations=[...r.experiment.training.map(o=>[o.time,exp(o.observed),'Training']),...r.experiment.heldOut.map(o=>[o.time,exp(o.observed),'Not used in fit'])];
  return heading('Bayesian inference','Hirai clearance random effect; deterministic one-dimensional posterior quadrature.')+
  '<div class="metrics">'+metric('Posterior eta mean',num(b.mean,4),'Dimensionless log effect')+metric('Eta MAP',num(r.posterior.etaMAP,4),'Grid mode')+metric('Posterior eta SD',num(b.sd,4),'Not fixed-effect uncertainty')+'</div>'+
  lineFigure({id:'density',title:'Prior and posterior density',desc:'Normalized finite-grid probability densities in eta coordinates. Zero training observations reproduces the prior.',xLabel:'Eta (log clearance effect)',yLabel:'Density',series,domainX:[series[0].points[0].x,series[0].points.at(-1).x],domainY:[0,Math.max(...series.flatMap(s=>s.points.map(p=>p.y)))*1.1],xFormat:v=>num(v,1)})+
  table('Parameter summaries',['Quantity','Prior','Posterior'],[['Eta mean',num(a.mean,4),num(b.mean,4)],['Eta 95% credible interval',interval(a),interval(b)],['CL/F median (L/h)',num(r.prior.clearanceSummary.median),num(r.posterior.clearanceSummary.median)],['CL/F 95% credible interval (L/h)',interval(r.prior.clearanceSummary),interval(r.posterior.clearanceSummary)],['Quadrature edge mass',exp(r.prior.edgeMass),exp(r.posterior.edgeMass)]])+
  table('Synthetic observations — unit input',['Time (h)','Observed response (ng/mL per µg)','Role'],observations)+
  '<p class="small muted">MAP is a grid-mode approximation. An additional observation need not reduce uncertainty in every realization. The fixed-effect model and error law are treated as known.</p>';
}
function uncertainty(v){
  const predictions=state.predictions??(state.predictions=buildPredictiveView(v));
  const f=v=>num(v*1000,3),points=(which,kind,field)=>predictions.map(p=>({x:p.time,y:p[which][kind][field]*1000}));
  const series=[{name:'Posterior latent mean',color:'#00675e',points:points('posterior','latent','mean')},{name:'Prior latent mean',color:'#355e95',dash:true,points:points('prior','latent','mean')}];
  const observed={upper:points('posterior','observed','upper95'),lower:points('posterior','observed','lower95'),color:'#9aa9bb',opacity:.36};
  const latent={upper:points('posterior','latent','upper95'),lower:points('posterior','latent','lower95'),color:'#46a192',opacity:.42};
  const y=[...observed.lower,...observed.upper,...latent.lower,...latent.upper,...series.flatMap(s=>s.points)].map(p=>p.y),max=Math.max(...y),min=Math.min(0,...y);
  const last=predictions.find(p=>p.time===48);
  return heading('Predictive uncertainty','Latent model concentration and a future noisy measurement are separate distributions.')+
  '<div class="metrics">'+metric('48 h latent mean',f(last.posterior.latent.mean),'pg/mL per µg input')+metric('48 h latent SD',f(last.posterior.latent.sd),'Parameter uncertainty')+metric('48 h observation SD',f(last.posterior.observed.sd),'Includes residual error')+'</div>'+
  lineFigure({id:'predictive',title:'Pointwise predictive intervals',desc:'Gray band: posterior observation 95% interval. Teal band: posterior latent 95% interval. Fixed sampling times, not simultaneous trajectory coverage.',xLabel:'Time after unit input (h)',yLabel:'Response (pg/mL per µg)',series,bands:[observed,latent],domainX:[6,72],domainY:[min,max*1.08]})+
  table('Posterior predictive summaries (pg/mL per µg input)',['Time (h)','Latent mean','Latent 95% interval','Observed 95% interval'],predictions.map(p=>[p.time,f(p.posterior.latent.mean),interval(p.posterior.latent,f),interval(p.posterior.observed,f)]))+
  '<p class="small muted">The proportional Gaussian observation model has negative support. No clipping is applied; a negative quantile is a property of this error model, not a physiological concentration. Structural and fixed-effect uncertainty are excluded.</p>';
}
function validation(data){
  const v=summarizeCalibration(data);
  const rows=v.rows.map(r=>[LABELS[r.id],r.n,num(r.eta.prior.rmse,4),num(r.eta.posterior.rmse,4),pct(r.eta.posterior.coverage.rate),pct(r.observed.posterior.coverage.rate)]);
  return heading('Synthetic validation','Archived results from a fixed 600-experiment same-model protocol, independent of the selected interactive settings.')+
  '<div class="metrics">'+metric('Synthetic experiments',v.n,'Two fixed scenarios')+metric('Eta 95% interval coverage',pct(v.etaCoverage),'Empirical inclusion')+metric('Held-out 95% coverage',pct(v.observationCoverage),'Noisy observations')+'</div>'+
  table('Parameter recovery and coverage',['Scenario','N','Prior eta RMSE','Posterior eta RMSE','Eta coverage','Observed coverage'],rows)+
  table('Held-out 48-hour observation RMSE (ng/mL per µg)',['Scenario','Prior RMSE','Posterior RMSE','Posterior Wilson 95% interval'],v.rows.map(r=>[LABELS[r.id],exp(r.observed.prior.rmse),exp(r.observed.posterior.rmse),pct(r.observed.posterior.coverage.lower)+' – '+pct(r.observed.posterior.coverage.upper)]))+
  table('Approximate posterior CDF rank counts',['Decile',...v.rows.map(r=>LABELS[r.id])],Array.from({length:10},(_,i)=>[(i*10)+'–'+((i+1)*10)+'%',...v.rows.map(r=>r.rankBins[i])]))+
  '<p class="notice">Same-model synthetic calibration only. Data-generating and inference assumptions coincide. No external patient data, model-misspecification study, clinical effectiveness or safety validation.</p><p class="small"><a href="../results/synthetic-calibration-v1.json">Archived JSON results</a> · <a href="https://github.com/goneyak/explainable-geriatric-digoxin-pk-simulator/blob/main/docs/synthetic-calibration.md">Protocol and limitations</a></p>';
}
function updateFixture(v){
  el('fixture').innerHTML='<h3>Fixed covariates</h3><dl><dt>CrCl</dt><dd>'+v.covariates.crcl+' mL/min</dd><dt>Weight</dt><dd>'+v.covariates.weight+' kg</dd><dt>Amiodarone</dt><dd>'+(v.covariates.amiodarone?'Present':'Absent')+'</dd><dt>Fit observations</dt><dd>'+v.count+'</dd></dl>';
}
let revision=0;
async function render(rebuild=false){
  const token=++revision;panel.setAttribute('aria-busy','true');
  try{
    if(rebuild||!state.view){state.view=buildResearchView({scenario:el('scenario').value,count:Number(el('count').value),convention:el('convention').value});state.predictions=null;updateFixture(state.view);}
    let markup;
    if(state.section==='population')markup=population(state.view);
    else if(state.section==='comparison')markup=comparison(state.view);
    else if(state.section==='bayesian')markup=bayesian(state.view);
    else if(state.section==='uncertainty')markup=uncertainty(state.view);
    else{
      if(!state.validation){const res=await fetch(new URL('../results/synthetic-calibration-v1.json',import.meta.url));if(!res.ok)throw new Error('Archived results could not be loaded.');state.validation=await res.json();}
      markup=validation(state.validation);
    }
    if(token!==revision)return;
    panel.innerHTML=markup;status.textContent=el('section-title').textContent+' updated for '+LABELS[state.view.scenario]+'.';
  }catch(error){
    if(token!==revision)return;
    panel.innerHTML='<h2 id="section-title">Research view unavailable</h2><p class="error" role="alert">The research data could not be loaded or calculated. Reload and try again. No result is displayed.</p>';
    console.error(error);
  }finally{if(token===revision)panel.setAttribute('aria-busy','false');}
}
document.querySelectorAll('[data-section]').forEach(button=>button.addEventListener('click',()=>{
  state.section=button.dataset.section;
  document.querySelectorAll('[data-section]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  render();
}));
['scenario','count','convention'].forEach(id=>el(id).addEventListener('change',()=>render(true)));
render(true);

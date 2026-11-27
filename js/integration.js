/* NEMS Organizational & Integration Layer — prototype event coordination. */
(function(){
  const KEY='nems-integration-demo-v1';
  const departments=[
    {id:'DEP-FE',name:'Frontend Development',code:'FRONTEND',description:'Web application, interface engineering and client experience',status:'Active'},
    {id:'DEP-BE',name:'Backend Development',code:'BACKEND',description:'Services, APIs, data systems and platform infrastructure',status:'Active'},
    {id:'DEP-FIN',name:'Finance',code:'FINANCE',description:'Budgets, accounting coordination and financial operations',status:'Active'},
    {id:'DEP-PROJ',name:'Projects',code:'PROJECTS',description:'Project planning, delivery and cross-functional coordination',status:'Active'},
    {id:'DEP-HR',name:'Human Resources',code:'HR',description:'People operations, recruitment and employee experience',status:'Active'},
    {id:'DEP-GOV',name:'Governance',code:'GOVERNANCE',description:'Corporate governance, board and ownership administration',status:'Active'},
    {id:'DEP-MKT',name:'Marketing & Communications',code:'MARKETING',description:'Brand, campaigns and communications',status:'Active'},
    {id:'DEP-ADMIN',name:'Administration',code:'ADMIN',description:'Company administration and shared services',status:'Active'},
    {id:'DEP-CONT',name:'Content & Partnerships',code:'CONTENT',description:'Creator relationships and content partnerships',status:'Active'},
    {id:'DEP-BRAND',name:'Brand & Creative',code:'CREATIVE',description:'Creative direction, design and brand assets',status:'Active'},
    {id:'DEP-PE',name:'Product & Engineering',code:'PRODUCT',description:'Product planning and engineering coordination',status:'Active'},
    {id:'DEP-FA',name:'Finance & Administration',code:'FIN-ADMIN',description:'Legacy combined finance and administration grouping',status:'Active'},
    {id:'DEP-PC',name:'People & Culture',code:'PEOPLE',description:'Legacy people and culture grouping',status:'Active'},
    {id:'DEP-LG',name:'Legal & Governance',code:'LEGAL',description:'Legacy legal and governance grouping',status:'Active'},
    {id:'DEP-EXEC',name:'Executive Office',code:'EXEC',description:'Executive coordination and leadership support',status:'Active'}
  ];
  const seed={departments,activity:[{id:'ACT-001',module:'System',action:'NEMS integration framework initialized',detail:'Department directory and shared event stream ready',at:new Date().toISOString(),actor:'NEMS Operator'}]};
  let state;try{state=JSON.parse(localStorage.getItem(KEY))||structuredClone(seed)}catch(e){state=JSON.parse(JSON.stringify(seed))}
  if(!Array.isArray(state.departments))state.departments=departments;
  if(!Array.isArray(state.activity))state.activity=[];
  const clone=x=>JSON.parse(JSON.stringify(x));
  function persist(){localStorage.setItem(KEY,JSON.stringify(state));window.dispatchEvent(new CustomEvent('nems:state-change',{detail:{source:'integration'}}));}
  function emit(module,action,detail,meta={}){
    const item={id:'ACT-'+Date.now()+'-'+Math.random().toString(36).slice(2,6),module,action,detail,at:new Date().toISOString(),actor:meta.actor||'NEMS Operator',entityId:meta.entityId||'',department:meta.department||''};
    state.activity.unshift(item);state.activity=state.activity.slice(0,100);persist();window.dispatchEvent(new CustomEvent('nems:event',{detail:item}));return item;
  }
  function addDepartment(data){const name=(data.name||'').trim();if(!name)throw Error('Department name is required.');if(state.departments.some(d=>d.name.toLowerCase()===name.toLowerCase()))throw Error('A department with this name already exists.');const d={id:'DEP-'+Date.now(),name,code:(data.code||name.replace(/[^a-z0-9]/gi,'').slice(0,12)).toUpperCase(),description:data.description||'',status:'Active'};state.departments.push(d);persist();emit('People & HR','Department created',`${name} department added to the organizational directory`,{department:name});return d;}
  function updateDepartment(id,patch){const d=state.departments.find(x=>x.id===id);if(!d)throw Error('Department not found.');Object.assign(d,patch);persist();emit('People & HR','Department updated',`${d.name} organizational details updated`,{department:d.name});return d;}
  function getDepartment(name){return state.departments.find(d=>d.name===name)||null;}
  function recordActivity(){return clone(state.activity);}
  function departmentsList(){return clone(state.departments);}
  function people(){return window.NEMSPeople?.people||[];}
  function governanceCounts(){return window.NEMS_Governance?.getSummary?.()||{total:0,open:0};}
  function documentCounts(){return window.NEMS_Documents?.getSummary?.()||{total:0,active:0,shared:0,deleted:0};}
  function dashboard(){const ps=people(),docs=documentCounts(),gov=governanceCounts();return {people:ps.length,activePeople:ps.filter(p=>p.status==='Active').length,onboarding:ps.filter(p=>p.status==='Onboarding').length,departments:state.departments.filter(d=>d.status==='Active').length,documents:docs.active,shared:docs.shared,deleted:docs.deleted,governance:gov.total,openGovernance:gov.open,activity:recordActivity()};}
  window.NEMSCore={emit,addDepartment,updateDepartment,getDepartment,departments:departmentsList,activity:recordActivity,dashboard,refresh(){persist();}};
  window.addEventListener('storage',e=>{if(e.key===KEY){try{state=JSON.parse(e.newValue)||state;window.dispatchEvent(new CustomEvent('nems:state-change',{detail:{source:'storage'}}));}catch(_){}}});
})();

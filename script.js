const STORAGE_KEY = "bunkbuddy_subjects_v1";
let subjects = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
let calendarDate = new Date();
const $ = id => document.getElementById(id);

function save(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(subjects)); }
function percent(s){ return s.held ? Math.round((s.attended/s.held)*100) : 0; }
function safeBunks(s){
  // Maximum additional absences while maintaining the subject's target attendance.
  // floor((attended - target*held)/(target)) is equivalent to the largest x where A/(H+x) >= target.
  if(!s.held) return 0;
  return Math.max(0, Math.floor((s.attended - (s.target/100)*s.held) / (s.target/100) + 1e-9));
}
function showToast(message){ const t=$("toast"); t.textContent=message; t.classList.add("show"); setTimeout(()=>t.classList.remove("show"),2200); }
function render(){
  const held=subjects.reduce((n,s)=>n+s.held,0), attended=subjects.reduce((n,s)=>n+s.attended,0), absent=held-attended;
  const overall=held?Math.round(attended/held*100):0;
  $("totalClasses").textContent=held; $("presentClasses").textContent=attended; $("absentClasses").textContent=absent;
  $("overallPercent").textContent=overall+"%";
  $("overallRing").style.background=`conic-gradient(#8875c3 ${overall*3.6}deg,#ffffffa8 0deg)`;
  $("safeBunks").textContent=subjects.length?subjects.reduce((n,s)=>n+safeBunks(s),0):0;
  const list=$("subjectList");
  if(!subjects.length){list.innerHTML='<div class="empty-state">No subjects yet. Add your first subject to get started! 🌷</div>';}
  else{
    list.innerHTML=subjects.map((s,i)=>{
      const p=percent(s), safe=safeBunks(s), low=p<s.target;
      return `<div class="subject-row">
        <div><div class="subject-title">${escapeHtml(s.name)}</div><div class="subject-meta">${s.attended} attended · ${s.held} held · ${safe} safe bunk${safe===1?"":"s"}</div></div>
        <div class="subject-percent" style="color:${low?'#cb829b':'#8170ba'}">${p}%</div>
        <div class="progress-track"><div class="progress-fill" style="width:${p}%;background:${low?'linear-gradient(90deg,#e5a1b7,#edc0ce)':''}"></div></div>
        <div class="subject-actions"><button class="small-action" data-action="present" data-id="${s.id}">＋ Present</button><button class="small-action" data-action="absent" data-id="${s.id}">＋ Absent</button><button class="small-action danger" data-action="delete" data-id="${s.id}">Delete</button></div>
      </div>`;
    }).join("");
  }
  updateForecast(overall,held);
  renderCalendar();
}
function escapeHtml(str){return String(str).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function updateForecast(overall,held){
  if(!subjects.length){$("forecastTitle").textContent="Your schedule is a blank canvas.";$("forecastText").textContent="Add subjects and attendance to see how many classes you can safely miss.";return;}
  const low=subjects.filter(s=>percent(s)<s.target);
  if(low.length){$("forecastTitle").textContent=`${low.length} subject${low.length>1?"s need":" needs"} a little love.`;$("forecastText").textContent=`Prioritise ${low.map(s=>s.name).join(", ")}. ${low.length===1?"This subject is":"These subjects are"} below your target.`;}
  else {$("forecastTitle").textContent="You're on a good track! ✨";$("forecastText").textContent=`Your overall attendance is ${overall}%. You have ${subjects.reduce((n,s)=>n+safeBunks(s),0)} safe bunk(s) across your subjects, based on each target.`;}
}
$("subjectList").addEventListener("click",e=>{
 const b=e.target.closest("button[data-action]");if(!b)return;
 const s=subjects.find(x=>x.id===b.dataset.id);if(!s)return;
 if(b.dataset.action==="present"){s.held++;s.attended++;showToast("Present marked. Keep it up! ♡");}
 if(b.dataset.action==="absent"){s.held++;showToast("Absence added. Be mindful of your target.");}
 if(b.dataset.action==="delete"){if(!confirm(`Delete ${s.name}? This cannot be undone.`))return;subjects=subjects.filter(x=>x.id!==s.id);showToast("Subject deleted.");}
 save();render();
});
function openModal(){$("subjectModal").classList.add("show");$("subjectName").focus();}
function closeModal(){$("subjectModal").classList.remove("show");$("subjectForm").reset();$("formError").textContent="";}
$("addSubjectBtn").addEventListener("click",openModal);$("closeModal").addEventListener("click",closeModal);
$("subjectModal").addEventListener("click",e=>{if(e.target===$("subjectModal"))closeModal();});
$("subjectForm").addEventListener("submit",e=>{
 e.preventDefault();
 const name=$("subjectName").value.trim(),held=Number($("classesHeld").value),attended=Number($("classesAttended").value),target=Number($("targetPercent").value);
 if(!name){$("formError").textContent="Please enter a subject name.";return;}
 if(!Number.isInteger(held)||!Number.isInteger(attended)||held<0||attended<0||attended>held){$("formError").textContent="Attended classes must be between 0 and classes held.";return;}
 if(!Number.isFinite(target)||target<1||target>100){$("formError").textContent="Target must be between 1 and 100.";return;}
 subjects.push({id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),name,held,attended,target});
 save();render();closeModal();showToast("Subject added successfully! 🌷");
});
$("viewAllBtn").addEventListener("click",()=>$("subjects").scrollIntoView({behavior:"smooth"}));

function renderCalendar(){
 const y=calendarDate.getFullYear(),m=calendarDate.getMonth();
 $("monthLabel").textContent=calendarDate.toLocaleDateString("en-IN",{month:"long",year:"numeric"});
 const grid=$("calendarGrid");const names=["SUN","MON","TUE","WED","THU","FRI","SAT"];
 grid.innerHTML=names.map(n=>`<div class="day-name">${n}</div>`).join("");
 const first=new Date(y,m,1).getDay(),days=new Date(y,m+1,0).getDate(),today=new Date();
 for(let i=0;i<first;i++)grid.innerHTML+='<div class="calendar-day muted"></div>';
 for(let d=1;d<=days;d++){
   const isToday=d===today.getDate()&&m===today.getMonth()&&y===today.getFullYear();
   grid.innerHTML+=`<div class="calendar-day ${isToday?'today':''}" title="Calendar date">${d}</div>`;
 }
}
$("prevMonth").addEventListener("click",()=>{calendarDate.setMonth(calendarDate.getMonth()-1);renderCalendar();});
$("nextMonth").addEventListener("click",()=>{calendarDate.setMonth(calendarDate.getMonth()+1);renderCalendar();});
render();
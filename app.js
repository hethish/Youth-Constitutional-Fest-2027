(() => {
  const menu = document.getElementById("menuToggle");
  const nav = document.getElementById("nav");
  menu?.addEventListener("click", () => nav.classList.toggle("open"));
  nav?.querySelectorAll("a").forEach(a => a.addEventListener("click", () => nav.classList.remove("open")));

  const sets = {
    school: [
      ["01","◈","Constitution Quiz","Test your knowledge of the Constitution, rights, institutions and Ambedkar's legacy.","TEAM EVENT · EXACTLY 2 STUDENTS"],
      ["02","✳","Speech Competition","Make a compelling case for equality, education and constitutional values.","INDIVIDUAL · 1 STUDENT"],
      ["03","▧","Poster Making","Translate constitutional ideals into a powerful visual message.","INDIVIDUAL · 1 STUDENT"],
      ["04","◉","Nukkad Natak","Use the power of theatre to spark conversations on social change.","TEAM EVENT · 5–10 STUDENTS"],
      ["05","▶","14 April Social Media Reel","Create an original reel on the meaning of 14 April, Ambedkar's vision or constitutional values.","INDIVIDUAL / TEAM · 1–3 STUDENTS"]
    ],
    university: [
      ["01","⚖","Parliamentary Debate","Explore constitutional morality, democracy and the challenges of public life.","TEAM EVENT · EXACTLY 2 STUDENTS"],
      ["02","▤","Youth Parliament","Step into a parliamentary role and deliberate on contemporary issues.","TEAM EVENT · 5–10 STUDENTS"],
      ["03","✎","Research Paper Presentation","Present original perspectives on Ambedkar, social justice and constitutionalism.","INDIVIDUAL · 1 STUDENT"],
      ["04","▶","Short Documentary","Tell a compelling story about constitutional values in contemporary India.","TEAM EVENT · 1–5 STUDENTS"],
      ["05","▶","14 April Social Media Reel","Create an original reel on the meaning of 14 April, Ambedkar's vision or constitutional values.","INDIVIDUAL / TEAM · 1–3 STUDENTS"]
    ]
  };
  const grid = document.getElementById("competitionGrid");
  function render(category) {
    grid.innerHTML = sets[category].map(c => `<article class="competition-card"><div class="card-number">${c[0]}</div><div class="card-icon">${c[1]}</div><h3>${c[2]}</h3><p>${c[3]}</p><span>${c[4]}</span></article>`).join("");
    document.querySelectorAll(".category-switch button").forEach(b => b.classList.toggle("active", b.dataset.category === category));
  }
  document.querySelectorAll(".category-switch button").forEach(b => b.addEventListener("click", () => render(b.dataset.category)));

  // Every selected activity has its own mandatory participant roster for certificate preparation.
  const rules = {
    "Constitution Quiz": {min:2,max:2,exact:2,scope:"school",note:"Exactly 2 students are mandatory."},
    "Speech Competition": {min:1,max:1,exact:1,scope:"school",note:"Individual entry: 1 student."},
    "Poster Making": {min:1,max:1,exact:1,scope:"school",note:"Individual entry: 1 student."},
    "Nukkad Natak": {min:5,max:10,scope:"school",note:"Team size: minimum 5 and maximum 10 students."},
    "Parliamentary Debate": {min:2,max:2,exact:2,scope:"university",note:"Exactly 2 students are mandatory for this registration format."},
    "Youth Parliament": {min:5,max:10,scope:"university",note:"Team size: minimum 5 and maximum 10 students."},
    "Research Paper Presentation": {min:1,max:1,exact:1,scope:"university",note:"Individual entry: 1 student."},
    "Short Documentary": {min:1,max:5,scope:"university",note:"Team size: minimum 1 and maximum 5 students."},
    "Reel Competition": {min:1,max:3,scope:"both",note:"Individual or team entry: 1 to 3 students."},
    "Essay Writing (online)": {min:1,max:1,exact:1,scope:"both",note:"Individual entry: 1 student."},
    "Photography (online)": {min:1,max:1,exact:1,scope:"both",note:"Individual entry: 1 student."}
  };
  const rosterHost = document.getElementById("participantRosters");
  const typeSelect = document.querySelector('[name="institutionType"]');
  const choices = document.getElementById("competitionChoices");
  const rosterCounts = {};
  const rosterValues = {};
  const safe = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function selectedActivityNames() {
    return [...form.querySelectorAll('input[name="competitions"]:checked')].map(x => x.value);
  }
  function currentScope() {
    return typeSelect.value === "School" ? "school" : (typeSelect.value === "College" || typeSelect.value === "University" ? "university" : "");
  }
  function captureRosterValues() {
    rosterHost.querySelectorAll("[data-activity]").forEach(section => {
      const activity = section.dataset.activity;
      rosterValues[activity] = {
        submissionLink: section.querySelector('[data-field="submissionLink"]')?.value || "",
        participants: [...section.querySelectorAll(".participant-entry")].map(row => ({
          name: row.querySelector('[data-field="name"]')?.value || "",
          classCourse: row.querySelector('[data-field="classCourse"]')?.value || ""
        }))
      };
    });
  }
  function updateChoiceVisibility() {
    const scope = currentScope();
    choices.querySelectorAll(".check-option").forEach(label => {
      const input = label.querySelector("input");
      const rule = rules[input.value];
      const allowed = !scope || !rule || rule.scope === "both" || rule.scope === scope;
      label.hidden = !allowed;
      if (!allowed && input.checked) input.checked = false;
    });
  }
  function renderRosters() {
    captureRosterValues();
    const names = selectedActivityNames();
    if (!names.length) {
      rosterHost.innerHTML = '<p class="roster-empty">Select one or more competitions above to add the required participant names.</p>';
      return;
    }
    rosterHost.innerHTML = names.map(activity => {
      const rule = rules[activity] || {min:1,max:1,exact:1,note:"One participant is required."};
      const defaultCount = rule.exact || rule.min;
      const count = Math.max(rule.min, Math.min(rule.max, Number(rosterCounts[activity] || defaultCount)));
      rosterCounts[activity] = count;
      const oldRoster = rosterValues[activity] || {};
      const old = oldRoster.participants || [];
      const reelLink = activity === "Reel Competition" ? `<label class="reel-link-field">Public reel link (optional at registration)<input data-field="submissionLink" type="url" maxlength="500" value="${safe(oldRoster.submissionLink||"")}" placeholder="https://www.instagram.com/reel/..."><small>If your reel is ready, paste its public Instagram / YouTube link. You may submit it later if not ready yet.</small></label>` : "";
      const countControl = rule.min === rule.max
        ? `<span class="roster-fixed">${count} ${count === 1 ? "participant" : "participants"} required</span>`
        : `<label class="roster-count">Number of participants <select data-count-for="${safe(activity)}">${Array.from({length:rule.max-rule.min+1},(_,i)=>rule.min+i).map(n=>`<option value="${n}" ${n===count?"selected":""}>${n}</option>`).join("")}</select></label>`;
      const entries = Array.from({length:count},(_,i)=>`<div class="participant-entry"><span class="participant-index">${String(i+1).padStart(2,"0")}</span><label>Full name (as on certificate) <b>*</b><input data-field="name" required maxlength="100" value="${safe(old[i]?.name||"")}" placeholder="Student's full name"></label><label>Class / Course / Semester <b>*</b><input data-field="classCourse" required maxlength="80" value="${safe(old[i]?.classCourse||"")}" placeholder="e.g. Class 10 / B.A. Semester II"></label></div>`).join("");
      return `<section class="roster-card" data-activity="${safe(activity)}"><div class="roster-card-head"><div><span class="roster-tag">PARTICIPANT LIST</span><h4>${safe(activity)}</h4><p>${safe(rule.note)}</p></div>${countControl}</div><div class="participant-list">${entries}${reelLink}</div></section>`;
    }).join("");
    rosterHost.querySelectorAll("[data-count-for]").forEach(select => select.addEventListener("change", () => {
      captureRosterValues();
      rosterCounts[select.dataset.countFor] = Number(select.value);
      renderRosters();
    }));
  }
  choices.querySelectorAll('input[name="competitions"]').forEach(input => input.addEventListener("change", renderRosters));
  typeSelect.addEventListener("change", () => { updateChoiceVisibility(); renderRosters(); });
  updateChoiceVisibility();

  const form = document.getElementById("registrationForm");
  const status = document.getElementById("formStatus");
  const frame = document.getElementById("submissionFrame");
  let pending = false;
  function showStatus(kind, message) {
    status.className = "form-status " + kind;
    status.textContent = message;
  }
  function buildStudentDetails() {
    captureRosterValues();
    const selected = selectedActivityNames();
    const result = [];
    for (const activity of selected) {
      const rule = rules[activity];
      const roster = rosterValues[activity] || {};
      const people = roster.participants || [];
      if (!rule || people.length < rule.min || people.length > rule.max || people.some(p => !p.name.trim() || !p.classCourse.trim())) {
        throw new Error(`Please provide all mandatory participant names and class/course details for ${activity}. Required: ${rule ? (rule.exact ? `exactly ${rule.exact}` : `${rule.min}–${rule.max}`) : "the specified"} participant(s).`);
      }
      result.push({activity, submissionLink: roster.submissionLink || "", participants:people.map((p,index)=>({serial:index+1,fullName:p.name.trim(),classCourse:p.classCourse.trim()}))});
    }
    return result;
  }
  window.addEventListener("message", event => {
    if (event.source !== frame.contentWindow) return;
    if (event.data && event.data.type === "YCF_REGISTRATION_RESULT") {
      pending = false;
      if (event.data.ok) {
        const confirmation = window.YCF_PENDING_CONFIRMATION || {};
        confirmation.registrationId = event.data.registrationId;
        try { sessionStorage.setItem("YCF_LAST_CONFIRMATION", JSON.stringify(confirmation)); } catch (_) {}
        showStatus("success", `Registration received. Reference: ${event.data.registrationId}. `);
        const link = document.createElement("a"); link.href = "confirmation.html"; link.textContent = " Download / print confirmation PDF"; link.className = "confirmation-link"; link.style.display = "inline-block"; link.style.marginLeft = "6px"; status.appendChild(link);
        form.reset(); Object.keys(rosterValues).forEach(k=>delete rosterValues[k]); Object.keys(rosterCounts).forEach(k=>delete rosterCounts[k]);
        updateChoiceVisibility(); renderRosters();
      } else showStatus("error", event.data.message || "We could not complete the registration. Please try again or contact the organising team.");
      const submit = form.querySelector('button[type="submit"]'); submit.disabled=false; submit.style.opacity="1";
    }
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (pending) return;
    const scriptUrl = (window.YCF_CONFIG && window.YCF_CONFIG.SCRIPT_URL || "").trim();
    if (!scriptUrl) {
      showStatus("error", "Registration is not activated yet. The website administrator must add the Google Apps Script URL in config.js before accepting registrations.");
      return;
    }
    if (!form.reportValidity()) return;
    let studentDetails;
    try {
      const selected = selectedActivityNames();
      if (!selected.length) throw new Error("Please select at least one competition.");
      studentDetails = buildStudentDetails();
    } catch (err) { showStatus("error", err.message); return; }
    document.getElementById("studentDetails").value = JSON.stringify(studentDetails);
    window.YCF_PENDING_CONFIRMATION = {
      institutionType: form.elements.institutionType.value,
      institutionName: form.elements.institutionName.value,
      city: form.elements.city.value,
      coordinatorName: form.elements.coordinatorName.value,
      email: form.elements.email.value,
      competitions: selectedActivityNames(),
      studentDetails
    };
    pending = true;
    showStatus("success", "Submitting your registration… Please keep this page open.");
    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true; submit.style.opacity = ".6";
    frame.onload = () => {
      setTimeout(() => {
        if (pending) {
          pending = false;
          showStatus("error", "We could not verify the submission response. Please check with the organising team before submitting again.");
          submit.disabled = false; submit.style.opacity = "1";
        }
      }, 12000);
    };
    form.action = scriptUrl; form.method = "POST"; form.target = "submissionFrame"; form.enctype = "application/x-www-form-urlencoded";
    form.submit();
  });
})();
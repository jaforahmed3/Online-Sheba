import { auth, db, storage } from './config.js';
import { signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { doc, getDoc, onSnapshot, collection, addDoc, query, where, orderBy, serverTimestamp, runTransaction, getDocs } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js";

let currentUser = null;
let currentBalance = 0;
let selectedTool = null;

// ================= TOOL LIST =================
let tools = [
    {
        id: 'new_birth_reg', title: 'নতুন জন্ম নিবন্ধন', price: 1150,
        inputs: [
            {label: 'নাম (বাংলায়)', type: 'text'}, {label: 'নাম (ইংরেজিতে)', type: 'text'}, {label: 'জন্ম তারিখ', type: 'date'}, {label: 'কত তম সন্তান', type: 'number'}, {label: 'লিঙ্গ', type: 'select', opts: ['Male','Female']},
            {label: 'পিতার নাম (বাংলা)', type: 'text'}, {label: 'পিতার নাম (ইংরেজি)', type: 'text'}, {label: 'পিতার NID', type: 'text'}, {label: 'পিতার জন্ম নিবন্ধন', type: 'text'},
            {label: 'মাতার নাম (বাংলা)', type: 'text'}, {label: 'মাতার নাম (ইংরেজি)', type: 'text'}, {label: 'মাতার NID', type: 'text'}, {label: 'মাতার জন্ম নিবন্ধন', type: 'text'},
            {label: 'ঠিকানা (বিস্তারিত)', type: 'textarea'}, {label: 'মোবাইল নং', type: 'text'}
        ]
    },
    {
        id: 'nid_corr', title: 'এন আইডি সংশোধন', price: 5500,
        inputs: [
            {label: 'ক্যাটাগরি', type: 'select', opts: ['ক (5500)','খ (6500)','গ (22000)','ঘ (32000)'], id:'nid_cat', onchange:'updateNidPrice'},
            {label: 'NID No', type: 'text'}, {label: 'বিস্তারিত', type: 'textarea'}, {label: 'ডকুমেন্ট', type: 'file'}
        ]
    },
    {
        id: 'school_cert', title: 'ইস্কুল সার্টিফিকেট নতুন', price: 22000,
        inputs: [
            {label: 'পরীক্ষা', type: 'select', opts: ['JSC (20k)','SSC (25k)','HSC (30k)','Honours (35k)','Masters (40k)'], id:'cert_type', onchange:'updateCertPrice'},
            {label: 'নাম', type: 'text'}, {label: 'পিতা/মাতা', type: 'text'}, {label: 'রোল/রেজি', type: 'text'}, {label: 'বোর্ড/সাল', type: 'text'}, {label: 'ঠিকানা', type: 'textarea'}
        ]
    },
    { id: 'sign_copy', title: 'সাইন কপি', price: 30, inputs: [{label: 'NID', type: 'text'}, {label: 'জন্ম সাল', type: 'text'}, {label: 'নাম', type: 'text'}] },
    { id: 'nid_pdf', title: 'এন আইডি পিডিএফ', price: 40, inputs: [{label: 'NID Number', type: 'text'}, {label: 'Birth Year', type: 'text'}] },
    { id: 'cert_res', title: 'সার্টিফিকেট রেজাল্ট পরিবর্তন', price: 0, inputs: [{label: 'Roll/Reg', type: 'text'}, {label: 'Board', type: 'select', opts:['Dhaka','Rajshahi','Comilla','Barisal','Jessore','Sylhet','Dinajpur']}, {label: 'Year', type: 'text'}, {label: 'Details', type: 'textarea'}] },
    { id: 'br_del', title: 'জন্ম নিবন্ধন ডিলিট', price: 5000, inputs: [{label: 'Birth Reg No', type: 'text'}, {label: 'Year', type: 'text'}, {label: 'কারণ', type: 'textarea'}] },
    { id: 'double_voter', title: 'ডাবল ভোটার ৪৫০০', price: 4500, inputs: [{label: 'NID No', type: 'text'}, {label: 'Birth Year', type: 'text'}, {label: 'Voter No', type: 'text'}] },
    { id: 'bkash_act', title: 'বিকাশ একাউন্ট একটিভ', price: 3300, inputs: [{label: 'বিকাশ নাম্বার', type: 'text'}, {label: 'কারণ', type: 'textarea'}] },
    { id: 'br_digi', title: 'জন্ম নিবন্ধন ডিজিটাল', price: 50, inputs: [{label: 'Birth Reg No', type: 'text'}, {label: 'Year', type: 'text'}] },
    { id: 'br_age', title: 'জন্ম নিবন্ধন বয়স সংশোধন', price: 5000, inputs: [{label: 'Birth Reg No', type: 'text'}, {label: 'বর্তমান সাল', type: 'text'}, {label: 'নতুন সাল', type: 'text'}] },
    {
        id: 'br_corr', title: 'জন্ম নিবন্ধন সংশোধন', price: 1500,
        inputs: [
            {label: 'ধরণ', type: 'select', opts:['নিজ নাম (1500)','পিতা/মাতা (2000)','ঠিকানা (3500)'], id:'br_type', onchange:'updateBrPrice'},
            {label: 'Birth Reg No', type: 'text'}, {label: 'Year', type: 'text'}, {label: 'সঠিক তথ্য', type: 'textarea'}, {label: 'প্রমাণপত্র', type: 'file'}
        ]
    }
];

// Auth & Setup
onAuthStateChanged(auth, async (user) => {
    if (!user) window.location.href = 'index.html';
    currentUser = user;
    
    // Admin Check
    const d = await getDoc(doc(db, "users", user.uid));
    if(d.data().role === 'admin') { await signOut(auth); alert("এডমিন লগইন পেজে যান"); window.location.href='admin_login.html'; return; }

    // Check if Tool configs exist in DB (For Admin Edit Feature)
    const toolConf = await getDocs(collection(db, "system_tools"));
    if(!toolConf.empty) {
        // If admin customized tools, override names/prices
        toolConf.forEach(doc => {
            const tData = doc.data();
            const idx = tools.findIndex(t => t.id === doc.id);
            if(idx > -1) { tools[idx].title = tData.title; tools[idx].price = tData.price; }
        });
    }

    onSnapshot(doc(db, "users", user.uid), (docSnap) => {
        if(docSnap.exists()){
            document.getElementById('u-name').innerText = docSnap.data().fullName;
            document.getElementById('u-balance').innerText = docSnap.data().balance;
            currentBalance = docSnap.data().balance;
        }
    });
    getDoc(doc(db, "settings", "notice")).then(n => { if(n.exists()) document.getElementById('notice-text').innerText = n.data().text; });

    renderTools();
    loadHistory();
});

function renderTools() {
    const grid = document.getElementById('tools-grid');
    grid.innerHTML = '';
    tools.forEach((t, i) => {
        grid.innerHTML += `<div class="tool-item" onclick="openTool(${i})"><i class="fas fa-file-alt fa-2x" style="color:#d63384"></i><h4>${t.title}</h4><span class="tool-price">${t.price>0?'৳ '+t.price:'Manual'}</span></div>`;
    });
}

window.openTool = (i) => {
    selectedTool = JSON.parse(JSON.stringify(tools[i]));
    document.getElementById('m-title').innerText = selectedTool.title;
    document.getElementById('m-price').innerText = selectedTool.price;
    document.getElementById('tool-modal').classList.remove('hidden');
    
    const div = document.getElementById('m-inputs'); div.innerHTML = '';
    selectedTool.inputs.forEach(inp => {
        let el = '';
        if(inp.type === 'select') {
            let opts = inp.opts.map(o => `<option value="${o}">${o}</option>`).join('');
            el = `<select class="dyn-input inp-f" id="${inp.id||''}" onchange="${inp.onchange ? inp.onchange+'(this)' : ''}">${opts}</select>`;
        } else if(inp.type === 'textarea') el = `<textarea class="dyn-input inp-f" rows="3"></textarea>`;
        else if(inp.type === 'file') el = `<input type="file" class="dyn-input inp-f" id="f-up">`;
        else el = `<input type="${inp.type}" class="dyn-input inp-f">`;
        div.innerHTML += `<div class="mt-2"><label class="dyn-label">${inp.label}</label>${el}</div>`;
    });
}

// Dynamic Price Handlers
window.updateNidPrice = (e) => setPrice(e.value.includes('5500')?5500 : e.value.includes('6500')?6500 : e.value.includes('22000')?22000 : 32000);
window.updateCertPrice = (e) => setPrice(e.value.includes('20k')?20000 : e.value.includes('25k')?25000 : e.value.includes('30k')?30000 : e.value.includes('35k')?35000 : 40000);
window.updateBrPrice = (e) => setPrice(e.value.includes('1500')?1500 : e.value.includes('2000')?2000 : 3500);
function setPrice(p) { selectedTool.price = p; document.getElementById('m-price').innerText = p; }

window.placeOrder = async () => {
    if(currentBalance < selectedTool.price) return Swal.fire("Low Balance", "Please Recharge", "warning");
    
    let data = {}; let fileToUpload = null;
    document.querySelectorAll('.inp-f').forEach((inp, idx) => {
        let label = selectedTool.inputs[idx].label;
        if(inp.type === 'file') { if(inp.files[0]) fileToUpload = inp.files[0]; }
        else data[label] = inp.value;
    });

    try {
        Swal.showLoading();
        let fileUrl = '';
        if(fileToUpload) {
            const r = ref(storage, `uploads/${Date.now()}_${fileToUpload.name}`);
            await uploadBytes(r, fileToUpload);
            fileUrl = await getDownloadURL(r);
        }

        await runTransaction(db, async (t) => {
            const ur = doc(db, "users", currentUser.uid);
            const u = await t.get(ur);
            if(u.data().balance < selectedTool.price) throw "Low Balance";
            t.update(ur, { balance: u.data().balance - selectedTool.price });
            t.set(doc(collection(db, "orders")), {
                userId: currentUser.uid, userName: u.data().fullName,
                toolName: selectedTool.title, price: selectedTool.price,
                data: data, userFile: fileUrl, status: 'pending', createdAt: serverTimestamp()
            });
        });
        Swal.fire("Success", "Order Placed", "success");
        closeModal();
    } catch(e) { Swal.fire("Error", e.message||e, "error"); }
}

window.submitRecharge = async () => {
    const a = Number(document.getElementById('rech-amount').value);
    const t = document.getElementById('rech-trx').value;
    if(!a || !t) return;
    await addDoc(collection(db, "recharges"), {
        userId: currentUser.uid, userName: document.getElementById('u-name').innerText,
        amount: a, trxId: t, status: 'pending', createdAt: serverTimestamp()
    });
    Swal.fire("Sent", "Wait for Approval", "success");
}

function loadHistory() {
    onSnapshot(query(collection(db,"orders"), where("userId","==",currentUser.uid), orderBy("createdAt","desc")), snap => {
        const tb = document.getElementById('history-table'); tb.innerHTML='';
        snap.forEach(d => {
            const o = d.data();
            let act = o.status === 'approved' && o.resultUrl ? `<a href="${o.resultUrl}" target="_blank">Download</a>` : o.status;
            tb.innerHTML += `<tr><td>${d.id.substr(0,5)}</td><td>${o.toolName}</td><td>${o.price}</td><td>${o.status}</td><td>${act}</td></tr>`;
        });
    });
}

window.showSection = (id) => { document.querySelectorAll('section').forEach(s=>s.classList.add('hidden')); document.getElementById('sec-'+id).classList.remove('hidden'); }
window.closeModal = () => document.getElementById('tool-modal').classList.add('hidden');
window.logout = () => signOut(auth).then(()=>window.location.href='index.html');
window.openChat = () => Swal.fire('Live Chat', 'এডমিনের সাথে কথা বলুন...', 'info');
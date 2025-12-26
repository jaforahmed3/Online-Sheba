import { auth, db, storage } from './config.js';
import { signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { doc, getDoc, onSnapshot, collection, updateDoc, query, orderBy, runTransaction, where, getDocs, setDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js";

onAuthStateChanged(auth, async (user) => {
    if (!user) window.location.href = 'index.html';
    const d = await getDoc(doc(db, "users", user.uid));
    if (d.data().role !== 'admin' && d.data().role !== 'sub-admin') { await signOut(auth); window.location.href = 'index.html'; }
    loadStats(); loadOrders(); loadRecharge(); loadUsers();
});

function loadStats(){
    onSnapshot(collection(db, "orders"), snap => {
        document.getElementById('st-orders').innerText = snap.size;
        let p=0, r=0; snap.forEach(d=>{ if(d.data().status==='pending') p++; if(d.data().status==='approved') r+=d.data().price; });
        document.getElementById('st-pending').innerText = p; document.getElementById('st-rev').innerText = r;
    });
    onSnapshot(collection(db, "users"), snap => document.getElementById('st-users').innerText = snap.size);
}

function loadOrders(){
    onSnapshot(query(collection(db, "orders"), orderBy("createdAt", "desc")), snap => {
        const b = document.getElementById('admin-orders-table'); b.innerHTML='';
        snap.forEach(d=>{
            const o = d.data();
            let info = ''; for(let k in o.data) info+=`<b>${k}:</b> ${o.data[k]}<br>`;
            if(o.userFile) info += `<a href="${o.userFile}" target="_blank" style="color:blue">User File</a>`;
            let act = o.status==='pending' ? `<button onclick="procOrder('${d.id}')" class="btn-success btn-sm">Process</button> <button onclick="rejectOrder('${d.id}','${o.userId}',${o.price})" class="btn-danger btn-sm">Reject</button>` : o.status;
            b.innerHTML+=`<tr><td>${o.userName}</td><td>${o.toolName}</td><td><small>${info}</small></td><td>${o.status}</td><td>${act}</td></tr>`;
        });
    });
}

window.procOrder = async(id) => {
    const {value: file} = await Swal.fire({title: 'Upload Result PDF/Img', input: 'file', showCancelButton: true});
    if(file){
        Swal.showLoading();
        const sRef = ref(storage, `results/${id}_${file.name}`);
        await uploadBytes(sRef, file);
        const url = await getDownloadURL(sRef);
        await updateDoc(doc(db, "orders", id), {status: 'approved', resultUrl: url});
        Swal.fire('Approved','','success');
    }
}

window.rejectOrder = async(oid, uid, price) => {
    const {value: reason} = await Swal.fire({input:'text', title:'Reject Reason'});
    if(reason){
        await runTransaction(db, async(t)=>{
            const ur = doc(db,"users",uid); const u = await t.get(ur);
            t.update(ur, {balance: (u.data().balance||0)+price});
            t.update(doc(db,"orders",oid), {status:'rejected', rejectReason: reason});
        });
        Swal.fire('Rejected','Refunded','success');
    }
}

function loadRecharge(){
    onSnapshot(query(collection(db, "recharges"), orderBy("createdAt", "desc")), snap => {
        const b = document.getElementById('admin-rech-table'); b.innerHTML='';
        snap.forEach(d=>{
            const r = d.data(); if(r.status!=='pending') return;
            b.innerHTML+=`<tr><td>${r.userName}</td><td>${r.amount}</td><td>${r.trxId}</td><td><button onclick="doRech('${d.id}','${r.userId}',${r.amount},true)" class="btn-success btn-sm">✔</button> <button onclick="doRech('${d.id}','${r.userId}',0,false)" class="btn-danger btn-sm">✖</button></td></tr>`;
        });
    });
}

window.doRech = async(rid, uid, amt, ok) => {
    await runTransaction(db, async(t)=>{
        if(ok){ const ur = doc(db,"users",uid); const u = await t.get(ur); t.update(ur, {balance: (u.data().balance||0)+amt}); }
        t.update(doc(db,"recharges",rid), {status: ok?'approved':'rejected'});
    });
    Swal.fire('Done','','success');
}

function loadUsers(){
    onSnapshot(collection(db,"users"), snap=>{
        const b = document.getElementById('admin-user-table'); b.innerHTML='';
        snap.forEach(d=>{
            const u=d.data();
            b.innerHTML+=`<tr><td>${u.fullName}</td><td>${u.email}</td><td>${u.balance}</td><td><button onclick="addMoney('${d.id}')" class="btn-success btn-sm">+</button></td></tr>`;
        });
    });
}

window.addMoney = async(uid) => {
    const {value: amt} = await Swal.fire({title:'Add Balance Manually', input:'number'});
    if(amt) {
        await runTransaction(db, async(t)=>{
            const r = doc(db,"users",uid); const u=await t.get(r);
            t.update(r, {balance: (u.data().balance||0)+Number(amt)});
        });
        Swal.fire('Added','','success');
    }
}

window.updateNotice = async() => { await setDoc(doc(db,"settings","notice"), {text: document.getElementById('adm-notice').value}); Swal.fire('Updated','','success'); }
window.toggleMaintenance = async() => {
    const r = doc(db,"settings","config"); const s = await getDoc(r);
    await setDoc(r, {maintenance: !(s.exists() && s.data().maintenance)}, {merge:true});
    Swal.fire('Toggled','','success');
}
window.makeSubAdmin = async() => {
    const q = query(collection(db,"users"), where("email","==",document.getElementById('sub-email').value));
    const snap = await getDocs(q);
    if(snap.empty) return Swal.fire('Err','User not found','error');
    snap.forEach(async d => await updateDoc(doc(db,"users",d.id), {role:'sub-admin'}));
    Swal.fire('Success','','success');
}

window.logout = () => signOut(auth).then(()=>location.href='index.html');
window.showAdminTab = (id) => { document.querySelectorAll('[id^="tab-"]').forEach(d=>d.classList.add('hidden')); document.getElementById('tab-'+id).classList.remove('hidden'); }
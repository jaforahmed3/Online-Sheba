import { auth, db } from './config.js';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { doc, setDoc, getDoc, serverTimestamp, query, collection, where, getDocs } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// Maintenance Check & Role Check
onAuthStateChanged(auth, async (user) => {
    if (user) {
        // Check Maintenance
        const settings = await getDoc(doc(db, "settings", "config"));
        if(settings.exists() && settings.data().maintenance && !window.location.pathname.includes('admin')) {
            await signOut(auth);
            Swal.fire('দুঃখিত', 'ওয়েবসাইট সাময়িক রক্ষণাবেক্ষণের জন্য বন্ধ আছে।', 'info');
            return;
        }

        if(window.location.pathname.includes('index.html') || window.location.pathname === '/') {
            const docRef = await getDoc(doc(db, "users", user.uid));
            if (docRef.exists()) {
                if (docRef.data().role === 'admin') {
                    await signOut(auth);
                    Swal.fire('ভুল', 'এটি ইউজার প্যানেল। এডমিন লগইন পেজ ব্যবহার করুন।', 'error');
                } else {
                    window.location.href = 'user.html';
                }
            }
        }
    }
});

// Login
document.getElementById('login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
        await signInWithEmailAndPassword(auth, document.getElementById('l-email').value, document.getElementById('l-pass').value);
    } catch (err) { Swal.fire("ত্রুটি", "ইমেইল বা পাসওয়ার্ড ভুল", "error"); }
});

// Register
document.getElementById('reg-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const phone = document.getElementById('r-phone').value;
    const email = document.getElementById('r-email').value;
    try {
        const q = query(collection(db, "users"), where("phone", "==", phone));
        if(!(await getDocs(q)).empty) throw new Error("এই নাম্বারে একাউন্ট আছে");
        const cred = await createUserWithEmailAndPassword(auth, email, document.getElementById('r-pass').value);
        await setDoc(doc(db, "users", cred.user.uid), {
            fullName: document.getElementById('r-name').value,
            username: document.getElementById('r-user').value,
            phone: phone, email: email, role: 'user', balance: 0, createdAt: serverTimestamp()
        });
        Swal.fire("সফল", "রেজিস্ট্রেশন হয়েছে", "success");
        setTimeout(() => window.location.reload(), 1500);
    } catch (err) { Swal.fire("ত্রুটি", err.message, "error"); }
});

window.resetPass = async () => {
    const { value: email } = await Swal.fire({ title: 'ইমেইল দিন', input: 'email', showCancelButton: true });
    if (email) { await sendPasswordResetEmail(auth, email); Swal.fire('সফল', 'ইমেইল চেক করুন', 'success'); }
}
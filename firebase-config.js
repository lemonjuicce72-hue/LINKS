const firebaseConfig = {
  apiKey: "AIzaSyB9PGskyh-Pm-W4cOc78laTRI_iyMOG1k0",
  authDomain: "portfolios-cde67.firebaseapp.com",
  projectId: "portfolios-cde67",
  storageBucket: "portfolios-cde67.firebasestorage.app",
  messagingSenderId: "330574445444",
  appId: "1:330574445444:web:e93613463da72511c13bd1",
  measurementId: "G-C942EQ7PX8"
};

function validateFirebaseConfig(config) {
  if (!config || typeof config !== 'object') return false;
  return Object.values(config).every(value => typeof value === 'string' && value.trim() && !value.includes('TU_'));
}

let db;

window.initFirebase = function () {
  if (db) return db;
  if (!validateFirebaseConfig(firebaseConfig)) {
    throw new Error('Configura tus valores de Firebase en firebase-config.js antes de usar el foro.');
  }

  if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
  }

  db = firebase.firestore();
  return db;
};

window.getAuth = function () {
  if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
  }
  return firebase.auth();
};

window.signUp = async function (email, password) {
  const auth = window.getAuth();
  const credentials = await auth.createUserWithEmailAndPassword(email, password);
  await window.createUserDocument(credentials.user);
  return credentials.user;
};

window.signIn = async function (email, password) {
  const auth = window.getAuth();
  const credentials = await auth.signInWithEmailAndPassword(email, password);
  return credentials.user;
};

window.signOutUser = async function () {
  const auth = window.getAuth();
  await auth.signOut();
};

window.onAuthStateChanged = function (callback) {
  const auth = window.getAuth();
  return auth.onAuthStateChanged(callback);
};

window.createUserDocument = async function (user) {
  const db = window.initFirebase();
  const userRef = db.collection('users').doc(user.uid);
  const snapshot = await userRef.get();
  if (!snapshot.exists) {
    const data = {
      email: user.email || '',
      ownerUid: user.uid,
      createdAt: firebase.firestore.Timestamp.now(),
      displayName: '',
      tagline: '',
      bio: '',
      website: '',
      avatar: '',
      theme: 'win95'
    };
    await userRef.set(data);
    return data;
  }
  return { id: snapshot.id, ...snapshot.data() };
};

window.updateUserProfile = async function (uid, updates) {
  const db = window.initFirebase();
  const userRef = db.collection('users').doc(uid);
  await userRef.update(updates);
  const snapshot = await userRef.get();
  return snapshot.exists ? { id: snapshot.id, ...snapshot.data() } : null;
};

window.getUserProfile = async function (uid) {
  const db = window.initFirebase();
  const snapshot = await db.collection('users').doc(uid).get();
  return snapshot.exists ? { id: snapshot.id, ...snapshot.data() } : null;
};

window.createPost = async function (post) {
  const db = window.initFirebase();
  const postsRef = db.collection('posts');
  const doc = await postsRef.add({
    title: post.title,
    content: post.content,
    author: post.author || 'Anónimo',
    ownerUid: post.ownerUid || null,
    createdAt: firebase.firestore.Timestamp.now()
  });
  return doc.id;
};

window.listenPosts = function (onUpdate) {
  const db = window.initFirebase();
  return db.collection('posts')
    .orderBy('createdAt', 'desc')
    .onSnapshot(snapshot => {
      const posts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      onUpdate(posts);
    });
};

window.addComment = async function (postId, comment) {
  const db = window.initFirebase();
  const commentsRef = db.collection('comments');
  await commentsRef.add({
    postId,
    author: comment.author || 'Anónimo',
    ownerUid: comment.ownerUid || null,
    content: comment.content,
    createdAt: firebase.firestore.Timestamp.now()
  });
};

window.getCommentsForPost = async function (postId) {
  const db = window.initFirebase();
  const snapshot = await db.collection('comments')
    .where('postId', '==', postId)
    .orderBy('createdAt', 'asc')
    .get();

  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

window.getStorage = function () {
  if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
  }
  return firebase.storage();
};

window.uploadAvatar = async function (userId, file) {
  const storage = window.getStorage();
  const storageRef = storage.ref();
  const avatarRef = storageRef.child(`avatars/${userId}/${file.name}`);
  
  const snapshot = await avatarRef.put(file);
  const downloadURL = await snapshot.ref.getDownloadURL();
  return downloadURL;
};

window.uploadPostImage = async function (userId, file) {
  const storage = window.getStorage();
  const storageRef = storage.ref();
  const imageRef = storageRef.child(`posts/${userId}/${Date.now()}_${file.name}`);
  
  const snapshot = await imageRef.put(file);
  const downloadURL = await snapshot.ref.getDownloadURL();
  return downloadURL;
};

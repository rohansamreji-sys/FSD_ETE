import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Routes, Route, Link, NavLink, useNavigate, useParams } from "react-router-dom";
import { MessageCircle, Search, Plus, Home, Bookmark, UserRound, LogOut, ArrowBigUp, ArrowBigDown, Sparkles, Flame, Clock3, Menu, X, ChevronRight, Users, Heart, Check } from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const topics = ["Technology", "Learning", "Design", "Gaming", "Fitness", "Lifestyle"];
const AuthContext = createContext(null);
const useAuth = () => useContext(AuthContext);

async function request(path, options = {}) {
  const token = localStorage.getItem("circle_token");
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(options.headers || {}) }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Something went wrong.");
  return data;
}

function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (localStorage.getItem("circle_token")) request("/auth/me").then(d => setUser(d.user)).catch(() => localStorage.removeItem("circle_token")).finally(() => setLoading(false));
    else setLoading(false);
  }, []);
  const login = async (email, password) => {
    const d = await request("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
    localStorage.setItem("circle_token", d.token); setUser(d.user);
  };
  const register = async (name, email, password) => {
    const d = await request("/auth/register", { method: "POST", body: JSON.stringify({ name, email, password }) });
    localStorage.setItem("circle_token", d.token); setUser(d.user);
  };
  const logout = () => { localStorage.removeItem("circle_token"); setUser(null); };
  const refreshUser = async () => { const d = await request("/auth/me"); setUser(d.user); };
  return <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>{children}</AuthContext.Provider>;
}

function App() {
  return <AuthProvider><Shell /></AuthProvider>;
}

function Shell() {
  const { user, logout, loading } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  if (loading) return <div className="min-h-screen grid place-items-center text-stone-500">Loading Circle…</div>;
  return <div className="min-h-screen">
    <header className="sticky top-0 z-30 bg-[#fbfbf8]/90 backdrop-blur border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 h-[72px] flex items-center gap-5">
        <button className="md:hidden p-2" onClick={() => setMobileOpen(!mobileOpen)}>{mobileOpen ? <X size={21}/> : <Menu size={21}/>}</button>
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <span className="w-9 h-9 rounded-xl bg-emerald-700 text-white grid place-items-center font-bold text-xl brand">c</span>
          <span className="brand text-[22px] font-extrabold tracking-tight">circle<span className="text-emerald-700">.</span></span>
        </Link>
        <div className="hidden md:block flex-1 max-w-xl"><SearchBox /></div>
        <div className="ml-auto flex items-center gap-2">
          <Link to="/create" className="hidden sm:flex items-center gap-2 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2.5 text-sm font-semibold"><Plus size={17}/> Create post</Link>
          {user ? <><Link to="/activity" className="hidden sm:flex p-2.5 rounded-full hover:bg-stone-100 text-stone-600"><Bookmark size={19}/></Link><div className="hidden sm:flex items-center gap-2 pl-2"><span className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 grid place-items-center text-sm font-bold">{user.name[0]?.toUpperCase()}</span><span className="text-sm font-semibold max-w-24 truncate">{user.name}</span></div><button title="Log out" onClick={logout} className="p-2.5 rounded-full hover:bg-stone-100 text-stone-500"><LogOut size={18}/></button></> : <Link to="/login" className="rounded-full border border-stone-300 hover:bg-stone-100 px-4 py-2.5 text-sm font-semibold">Log in</Link>}
        </div>
      </div>
      <div className="md:hidden px-4 pb-3"><SearchBox /></div>
      {mobileOpen && <div className="md:hidden border-t border-stone-200 p-3 bg-white flex flex-col gap-1"><MobileLink to="/" icon={<Home size={18}/>} label="Home" close={()=>setMobileOpen(false)}/><MobileLink to="/activity" icon={<Bookmark size={18}/>} label="My activity" close={()=>setMobileOpen(false)}/><MobileLink to="/create" icon={<Plus size={18}/>} label="Create a post" close={()=>setMobileOpen(false)}/></div>}
    </header>
    <main className="max-w-7xl mx-auto px-4 py-7">
      <Routes>
        <Route path="/" element={<FeedPage/>}/>
        <Route path="/login" element={<AuthPage mode="login"/>}/>
        <Route path="/register" element={<AuthPage mode="register"/>}/>
        <Route path="/create" element={<CreatePage/>}/>
        <Route path="/post/:id" element={<PostPage/>}/>
        <Route path="/activity" element={<ActivityPage/>}/>
        <Route path="*" element={<NotFound/>}/>
      </Routes>
    </main>
    <footer className="max-w-7xl mx-auto px-4 py-8 text-xs text-stone-400 flex justify-between border-t border-stone-200"><span>© 2026 Circle Community</span><span>Thoughtful conversations, together.</span></footer>
  </div>;
}

function MobileLink({to,icon,label,close}) { return <NavLink onClick={close} to={to} className="flex items-center gap-3 p-3 rounded-xl hover:bg-stone-100 text-sm font-medium">{icon}{label}</NavLink>; }

function SearchBox() {
  const [value,setValue] = useState("");
  const navigate = useNavigate();
  return <form onSubmit={e=>{e.preventDefault();navigate(`/?q=${encodeURIComponent(value)}`);}} className="relative">
    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" size={18}/>
    <input value={value} onChange={e=>setValue(e.target.value)} placeholder="Search discussions, topics..." className="w-full bg-stone-100 focus:bg-white border border-transparent focus:border-emerald-300 rounded-full py-3 pl-11 pr-4 text-sm outline-none transition"/>
  </form>;
}

function SidePanel({user, interests, setInterests}) {
  return <aside className="space-y-5">
    <section className="bg-[#e9f2ec] rounded-2xl p-5">
      <div className="flex items-center gap-2 text-emerald-800 mb-3"><Sparkles size={18}/><span className="text-xs font-bold uppercase tracking-wider">A better kind of feed</span></div>
      <h2 className="text-xl font-extrabold leading-tight mb-2">Find your people. Share what matters.</h2>
      <p className="text-sm text-emerald-950/70 leading-relaxed">Explore useful conversations, exchange ideas and learn from communities that share your interests.</p>
      {!user && <Link to="/register" className="inline-flex mt-4 bg-emerald-800 text-white rounded-full px-4 py-2.5 text-sm font-semibold">Join Circle <ChevronRight size={16}/></Link>}
    </section>
    <section className="bg-white border border-stone-200 rounded-2xl p-5">
      <div className="flex justify-between items-center mb-3"><h3 className="font-bold">Explore topics</h3><span className="text-xs text-stone-400">Topics</span></div>
      <div className="flex flex-wrap gap-2">{topics.map(t=><button key={t} onClick={()=>setInterests?.([t])} className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${interests?.includes(t)?"bg-emerald-50 border-emerald-300 text-emerald-800":"bg-white border-stone-200 text-stone-600 hover:border-emerald-300"}`}>{t}</button>)}</div>
    </section>
    <section className="px-2 text-xs text-stone-400 leading-relaxed"><p className="font-semibold text-stone-500 mb-1">About this project</p><p>Circle is an examination MVP demonstrating React, Express APIs, JWT authentication and MongoDB data storage.</p></section>
  </aside>;
}

function FeedPage() {
  const {user} = useAuth();
  const [posts,setPosts] = useState([]);
  const [topic,setTopic] = useState("All");
  const [sort,setSort] = useState("latest");
  const [query,setQuery] = useState(new URLSearchParams(location.search).get("q") || "");
  const [interests,setInterests] = useState(user?.interests || []);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  useEffect(()=>{setInterests(user?.interests || []);},[user]);
  useEffect(()=>{setLoading(true);request(`/posts?q=${encodeURIComponent(query)}&topic=${encodeURIComponent(topic)}&sort=${sort}&interests=${encodeURIComponent(interests.join(","))}`).then(setPosts).catch(e=>setError(e.message)).finally(()=>setLoading(false));},[query,topic,sort,interests]);
  const saveInterests = async (next) => { setInterests(next); if(user) try { await request("/users/me/interests",{method:"PUT",body:JSON.stringify({interests:next})}); } catch {} };
  return <div className="grid lg:grid-cols-[minmax(0,1fr)_320px] gap-8">
    <section>
      <div className="mb-6"><p className="text-emerald-700 text-xs font-bold tracking-[.16em] uppercase mb-2">Community, without the noise</p><h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">Good conversations <span className="text-emerald-700">start here.</span></h1><p className="text-stone-500 mt-2">Discover ideas, ask questions and share what you've learned.</p></div>
      <div className="bg-white border border-stone-200 rounded-2xl p-3 mb-4 flex flex-wrap gap-2 items-center">
        <div className="flex gap-1 mr-auto">{[["latest","Latest",Clock3],["popular","Popular",Flame],["for-you","For you",Sparkles]].map(([v,l,I])=><button key={v} onClick={()=>setSort(v)} className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold ${sort===v?"bg-emerald-50 text-emerald-800":"text-stone-500 hover:bg-stone-50"}`}><I size={15}/>{l}</button>)}</div>
        <select value={topic} onChange={e=>setTopic(e.target.value)} className="bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-sm outline-none"><option>All</option>{topics.map(t=><option key={t}>{t}</option>)}</select>
      </div>
      {sort==="for-you" && <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3 mb-4 text-xs text-emerald-900">Your feed prioritises topics you follow. Choose your interests in the panel or your activity page.</div>}
      {error && <Notice>{error}</Notice>}
      {loading ? <div className="py-16 text-center text-stone-400">Loading discussions…</div> : posts.length ? <div className="space-y-3">{posts.map(p=><PostCard key={p._id} post={p} refresh={()=>request(`/posts?q=${encodeURIComponent(query)}&topic=${encodeURIComponent(topic)}&sort=${sort}&interests=${encodeURIComponent(interests.join(","))}`).then(setPosts)}/>)}</div> : <Empty title="No discussions found" text="Try another search or topic, or start a new conversation." action={<Link to="/create" className="text-emerald-800 font-bold">Create a post</Link>}/>}
    </section>
    <div className="space-y-5"><SidePanel user={user} interests={interests} setInterests={t=>{setTopic(t[0]);}}/><InterestEditor user={user} interests={interests} onSave={saveInterests}/></div>
  </div>;
}

function InterestEditor({user,interests,onSave}) {
  const [open,setOpen]=useState(false); const [draft,setDraft]=useState(interests);
  useEffect(()=>setDraft(interests),[interests]);
  if(!user) return null;
  return <section className="bg-white border border-stone-200 rounded-2xl p-5"><div className="flex items-center justify-between"><h3 className="font-bold">Your interests</h3><button onClick={()=>setOpen(!open)} className="text-xs text-emerald-700 font-bold">{open?"Close":"Edit"}</button></div><p className="text-xs text-stone-500 mt-1 mb-3">Choose topics to personalise your feed.</p>
    {open ? <><div className="flex flex-wrap gap-2">{topics.map(t=><button key={t} onClick={()=>setDraft(d=>d.includes(t)?d.filter(x=>x!==t):[...d,t])} className={`px-3 py-2 rounded-full text-xs border ${draft.includes(t)?"bg-emerald-50 border-emerald-300 text-emerald-800":"border-stone-200 text-stone-600"}`}>{draft.includes(t)?"✓ ":""}{t}</button>)}</div><button onClick={()=>{onSave(draft);setOpen(false);}} className="mt-4 w-full bg-emerald-700 text-white rounded-xl py-2 text-sm font-semibold">Save interests</button></> : <div className="flex flex-wrap gap-2">{interests.length?interests.map(t=><span key={t} className="bg-stone-100 rounded-full px-3 py-1.5 text-xs">{t}</span>):<span className="text-xs text-stone-400">No interests selected yet.</span>}</div>}
  </section>;
}

function PostCard({post,refresh}) {
  const {user}=useAuth(); const [busy,setBusy]=useState(false); const [saved,setSaved]=useState(false);
  const score=post.score ?? ((post.upvotes?.length||0)-(post.downvotes?.length||0));
  const vote=async value=>{if(!user)return alert("Please log in to vote.");setBusy(true);try{await request(`/posts/${post._id}/vote`,{method:"POST",body:JSON.stringify({value})});refresh();}catch(e){alert(e.message)}finally{setBusy(false)}};
  const save=async()=>{if(!user)return alert("Please log in to save posts.");try{const d=await request(`/posts/${post._id}/save`,{method:"POST"});setSaved(d.saved);}catch(e){alert(e.message)}};
  return <article className="bg-white border border-stone-200 hover:border-stone-300 rounded-2xl p-4 sm:p-5 transition">
    <div className="flex items-center gap-2 text-xs text-stone-400 mb-3"><span className="bg-emerald-50 text-emerald-800 rounded-full px-2.5 py-1 font-bold">{post.topic}</span><span>by {post.authorName}</span><span>·</span><span>{new Date(post.createdAt).toLocaleDateString()}</span></div>
    <Link to={`/post/${post._id}`} className="block"><h2 className="text-lg font-extrabold leading-snug hover:text-emerald-800">{post.title}</h2><p className="text-sm text-stone-500 mt-2 leading-relaxed line-clamp-3">{post.body}</p></Link>
    <div className="flex items-center gap-2 mt-4 pt-3 border-t border-stone-100">
      <div className="flex items-center bg-stone-50 rounded-full p-1"><button disabled={busy} onClick={()=>vote(1)} title="Upvote" className="p-1.5 rounded-full hover:bg-emerald-100 text-stone-500 hover:text-emerald-800"><ArrowBigUp size={18}/></button><span className="text-xs font-bold min-w-5 text-center">{score}</span><button disabled={busy} onClick={()=>vote(-1)} title="Downvote" className="p-1.5 rounded-full hover:bg-rose-100 text-stone-500 hover:text-rose-700"><ArrowBigDown size={18}/></button></div>
      <Link to={`/post/${post._id}`} className="flex items-center gap-1.5 text-xs text-stone-500 hover:text-emerald-800 px-2"><MessageCircle size={16}/> Join discussion</Link>
      <button onClick={save} className={`ml-auto flex items-center gap-1.5 text-xs px-2 py-1.5 rounded-lg ${saved?"text-emerald-800 bg-emerald-50":"text-stone-400 hover:bg-stone-50"}`}><Bookmark size={15}/>{saved?"Saved":"Save"}</button>
    </div>
  </article>;
}

function CreatePage() {
  const {user}=useAuth(); const navigate=useNavigate(); const [form,setForm]=useState({title:"",body:"",topic:"Technology"}); const [error,setError]=useState(""); const [busy,setBusy]=useState(false);
  if(!user)return <AuthRequired/>;
  const submit=async e=>{e.preventDefault();setError("");if(form.title.trim().length<8)return setError("Please use a more descriptive title (at least 8 characters).");if(form.body.trim().length<15)return setError("Please add a little more detail (at least 15 characters).");setBusy(true);try{const p=await request("/posts",{method:"POST",body:JSON.stringify(form)});navigate(`/post/${p._id}`);}catch(e){setError(e.message)}finally{setBusy(false)}};
  return <div className="max-w-2xl mx-auto"><Link to="/" className="text-sm text-stone-500 hover:text-emerald-700">← Back to discussions</Link><div className="mt-5 mb-6"><p className="text-xs uppercase tracking-widest text-emerald-700 font-bold">Share something meaningful</p><h1 className="text-3xl font-extrabold mt-2">Create a discussion</h1><p className="text-stone-500 mt-2">Ask a question, share an idea or start a conversation.</p></div>
    <form onSubmit={submit} className="bg-white border border-stone-200 rounded-2xl p-6 space-y-5">
      <Field label="Discussion title"><input required maxLength={140} value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="What would you like to discuss?" className="field"/></Field>
      <Field label="Topic"><select value={form.topic} onChange={e=>setForm({...form,topic:e.target.value})} className="field">{topics.map(t=><option key={t}>{t}</option>)}</select></Field>
      <Field label="Your message"><textarea required minLength={15} maxLength={5000} rows={7} value={form.body} onChange={e=>setForm({...form,body:e.target.value})} placeholder="Add context and details so the community can join in…" className="field resize-y"/></Field>
      {error&&<Notice>{error}</Notice>}<button disabled={busy} className="w-full bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white rounded-xl py-3 font-bold">{busy?"Publishing…":"Publish discussion"}</button>
    </form>
  </div>;
}

function PostPage() {
  const {id}=useParams(); const {user}=useAuth(); const [post,setPost]=useState(null); const [text,setText]=useState(""); const [error,setError]=useState(""); const [loading,setLoading]=useState(true);
  const load=()=>request(`/posts/${id}`).then(setPost).catch(e=>setError(e.message)).finally(()=>setLoading(false));
  useEffect(()=>{load();},[id]);
  const comment=async e=>{e.preventDefault();if(!user)return setError("Please log in to comment.");try{await request(`/posts/${id}/comments`,{method:"POST",body:JSON.stringify({text})});setText("");load();}catch(e){setError(e.message)}};
  if(loading)return <div className="text-center py-16 text-stone-400">Loading discussion…</div>;
  if(!post)return <Empty title="Discussion unavailable" text={error||"This post could not be found."}/>;
  return <div className="max-w-3xl mx-auto"><Link to="/" className="text-sm text-stone-500 hover:text-emerald-700">← All discussions</Link>
    <article className="bg-white border border-stone-200 rounded-2xl p-6 mt-5"><div className="flex items-center gap-2 text-xs text-stone-400 mb-4"><span className="bg-emerald-50 text-emerald-800 rounded-full px-3 py-1 font-bold">{post.topic}</span><span>by {post.authorName}</span><span>·</span><span>{new Date(post.createdAt).toLocaleString()}</span></div><h1 className="text-2xl sm:text-3xl font-extrabold leading-tight">{post.title}</h1><p className="mt-5 text-stone-600 leading-8 whitespace-pre-wrap">{post.body}</p><div className="mt-6 pt-4 border-t border-stone-100 flex items-center gap-2 text-sm text-stone-500"><Heart size={16}/>{post.score} community votes <span className="ml-auto">{post.comments?.length||0} comments</span></div></article>
    <section className="mt-7"><h2 className="text-xl font-extrabold mb-4">Join the conversation</h2><form onSubmit={comment} className="bg-white border border-stone-200 rounded-2xl p-4"><textarea value={text} onChange={e=>setText(e.target.value)} rows={3} minLength={2} maxLength={1000} placeholder={user?"Share a thoughtful reply…":"Log in to add a comment"} className="field resize-y"/>{error&&<p className="text-sm text-rose-600 mt-2">{error}</p>}<div className="flex justify-end mt-3"><button className="bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-sm font-bold">Post comment</button></div></form>
      <div className="mt-4 space-y-3">{post.comments?.map(c=><div key={c._id} className="bg-white border border-stone-200 rounded-2xl p-4"><div className="text-xs text-stone-400 mb-2"><b className="text-stone-700">{c.authorName}</b> · {new Date(c.createdAt).toLocaleString()}</div><p className="text-sm leading-relaxed text-stone-600 whitespace-pre-wrap">{c.text}</p></div>)}</div>
    </section>
  </div>;
}

function ActivityPage() {
  const {user}=useAuth(); const [data,setData]=useState({posts:[],saved:[]}); const [tab,setTab]=useState("saved"); const [interests,setInterests]=useState(user?.interests||[]); const [message,setMessage]=useState("");
  useEffect(()=>{if(user)request("/users/me/activity").then(setData).catch(e=>setMessage(e.message));},[user]);
  useEffect(()=>setInterests(user?.interests||[]),[user]);
  if(!user)return <AuthRequired/>;
  const saveInterests=async()=>{try{await request("/users/me/interests",{method:"PUT",body:JSON.stringify({interests})});setMessage("Your interests have been updated.");}catch(e){setMessage(e.message)}};
  return <div className="max-w-4xl mx-auto"><p className="text-xs uppercase tracking-widest text-emerald-700 font-bold">Your corner of Circle</p><h1 className="text-3xl font-extrabold mt-2">My activity</h1><p className="text-stone-500 mt-2">Keep track of the conversations you started and saved.</p>
    <div className="grid sm:grid-cols-2 gap-3 mt-6 mb-6"><div className="bg-white border border-stone-200 rounded-2xl p-5"><p className="text-sm text-stone-500">Discussions created</p><p className="text-3xl font-extrabold mt-1">{data.posts.length}</p></div><div className="bg-white border border-stone-200 rounded-2xl p-5"><p className="text-sm text-stone-500">Saved discussions</p><p className="text-3xl font-extrabold mt-1">{data.saved.length}</p></div></div>
    <section className="bg-white border border-stone-200 rounded-2xl p-5 mb-6"><h2 className="font-extrabold">Personalise your feed</h2><p className="text-sm text-stone-500 mt-1 mb-4">Choose topics that interest you. The For you feed will prioritise these topics.</p><div className="flex flex-wrap gap-2">{topics.map(t=><button key={t} onClick={()=>setInterests(a=>a.includes(t)?a.filter(x=>x!==t):[...a,t])} className={`px-3 py-2 rounded-full text-xs font-semibold border ${interests.includes(t)?"bg-emerald-50 text-emerald-800 border-emerald-300":"border-stone-200 text-stone-600"}`}>{interests.includes(t)?"✓ ":""}{t}</button>)}</div><button onClick={saveInterests} className="mt-4 bg-emerald-700 text-white rounded-xl px-4 py-2 text-sm font-bold">Save interests</button>{message&&<span className="text-xs text-emerald-700 ml-3">{message}</span>}</section>
    <div className="flex gap-2 border-b border-stone-200 mb-4"><button onClick={()=>setTab("saved")} className={`px-4 py-3 text-sm font-bold border-b-2 ${tab==="saved"?"border-emerald-700 text-emerald-800":"border-transparent text-stone-400"}`}>Saved</button><button onClick={()=>setTab("posts")} className={`px-4 py-3 text-sm font-bold border-b-2 ${tab==="posts"?"border-emerald-700 text-emerald-800":"border-transparent text-stone-400"}`}>My posts</button></div>
    {(tab==="saved"?data.saved:data.posts).length?<div className="space-y-3">{(tab==="saved"?data.saved:data.posts).map(p=><PostCard key={p._id} post={{...p,score:(p.upvotes?.length||0)-(p.downvotes?.length||0)}} refresh={()=>request("/users/me/activity").then(setData)}/>)}</div>:<Empty title={tab==="saved"?"Nothing saved yet":"You haven't posted yet"} text={tab==="saved"?"Save discussions from the feed to find them here.":"Start a discussion and it will appear here."}/>}
  </div>;
}

function AuthPage({mode}) {
  const {login,register,user}=useAuth(); const navigate=useNavigate(); const [form,setForm]=useState({name:"",email:"",password:""}); const [error,setError]=useState(""); const [busy,setBusy]=useState(false);
  useEffect(()=>{if(user)navigate("/");},[user]);
  const submit=async e=>{e.preventDefault();setError("");setBusy(true);try{if(mode==="login")await login(form.email,form.password);else await register(form.name,form.email,form.password);navigate("/");}catch(e){setError(e.message)}finally{setBusy(false)}};
  return <div className="max-w-md mx-auto py-6"><div className="bg-white border border-stone-200 rounded-3xl p-7 sm:p-9 shadow-sm"><div className="w-12 h-12 rounded-2xl bg-emerald-700 text-white grid place-items-center text-2xl font-extrabold brand mb-5">c</div><h1 className="text-2xl font-extrabold">{mode==="login"?"Welcome back":"Join the conversation"}</h1><p className="text-sm text-stone-500 mt-2">{mode==="login"?"Log in to continue to your communities.":"Create an account and find your community."}</p>
    <form onSubmit={submit} className="mt-6 space-y-4">{mode==="register"&&<Field label="Your name"><input required maxLength={40} value={form.name} onChange={e=>setForm({...form,name:e.target.value})} className="field" placeholder="Alex Morgan"/></Field>}<Field label="Email address"><input required type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} className="field" placeholder="you@example.com"/></Field><Field label="Password"><input required minLength={6} type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} className="field" placeholder="At least 6 characters"/></Field>{error&&<Notice>{error}</Notice>}<button disabled={busy} className="w-full bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl py-3 font-bold disabled:opacity-60">{busy?"Please wait…":mode==="login"?"Log in":"Create account"}</button></form>
    <p className="text-sm text-center text-stone-500 mt-6">{mode==="login"?"New to Circle? ":"Already have an account? "}<Link className="text-emerald-800 font-bold" to={mode==="login"?"/register":"/login"}>{mode==="login"?"Create an account":"Log in"}</Link></p></div></div>;
}

function AuthRequired(){return <div className="max-w-lg mx-auto py-16 text-center"><div className="w-14 h-14 bg-emerald-50 text-emerald-800 rounded-2xl grid place-items-center mx-auto"><UserRound/></div><h1 className="text-2xl font-extrabold mt-4">Log in to continue</h1><p className="text-stone-500 mt-2 mb-5">You need an account to use this feature.</p><Link to="/login" className="inline-block bg-emerald-700 text-white rounded-full px-6 py-3 text-sm font-bold">Log in</Link></div>}
function Field({label,children}){return <label className="block"><span className="block text-sm font-semibold mb-2">{label}</span>{children}</label>}
function Notice({children}){return <div className="bg-rose-50 border border-rose-100 text-rose-700 rounded-xl p-3 text-sm">{children}</div>}
function Empty({title,text,action}){return <div className="bg-white border border-dashed border-stone-300 rounded-2xl py-14 px-6 text-center"><div className="w-11 h-11 rounded-xl bg-stone-100 grid place-items-center mx-auto text-stone-400"><MessageCircle/></div><h3 className="font-extrabold mt-3">{title}</h3><p className="text-sm text-stone-500 mt-1">{text}</p>{action&&<div className="mt-3">{action}</div>}</div>}
function NotFound(){return <Empty title="Page not found" text="The page you're looking for doesn't exist." action={<Link to="/" className="text-emerald-800 font-bold">Return home</Link>}/>}

export default App;

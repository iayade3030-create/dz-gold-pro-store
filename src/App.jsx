import React, { useEffect, useMemo, useState } from 'react'
import { supabase } from './supabase'
import { ShoppingBag, UserRound, LogOut, Plus, Minus, Trash2, Search, Gamepad2, Menu, X, ShieldCheck, PackageCheck, RefreshCw, Upload, CheckCircle2, AlertCircle } from 'lucide-react'

const money = n => new Intl.NumberFormat('ar-DZ').format(Number(n || 0)) + ' دج'
const categories = ['الكل','PUBG Mobile','Free Fire','Razer Gold','Flexy','الإنترنت','بطاقات رقمية']
const statusLabels = { pending_payment:'بانتظار الدفع', payment_submitted:'إثبات مرسل - قيد المراجعة', paid:'تم تأكيد الدفع', processing:'قيد التنفيذ', completed:'مكتمل', rejected:'مرفوض', cancelled:'ملغي' }

export default function App() {
  const [session,setSession] = useState(null)
  const [profile,setProfile] = useState(null)
  const [products,setProducts] = useState([])
  const [settings,setSettings] = useState(null)
  const [orders,setOrders] = useState([])
  const [cart,setCart] = useState([])
  const [category,setCategory] = useState('الكل')
  const [search,setSearch] = useState('')
  const [view,setView] = useState('store')
  const [authMode,setAuthMode] = useState('login')
  const [email,setEmail] = useState('')
  const [password,setPassword] = useState('')
  const [fullName,setFullName] = useState('')
  const [phone,setPhone] = useState('')
  const [playerId,setPlayerId] = useState('')
  const [notes,setNotes] = useState('')
  const [reference,setReference] = useState('')
  const [proof,setProof] = useState(null)
  const [selectedOrder,setSelectedOrder] = useState(null)
  const [busy,setBusy] = useState(false)
  const [message,setMessage] = useState('')
  const [error,setError] = useState('')
  const [mobileMenu,setMobileMenu] = useState(false)
  const [newProduct,setNewProduct] = useState({name:'',category:'PUBG Mobile',price_dzd:'',description:'',stock_quantity:'0'})
  const [adminNote,setAdminNote] = useState('')

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({data}) => setSession(data.session))
    const {data:{subscription}} = supabase.auth.onAuthStateChange((_event,s) => setSession(s))
    return () => subscription.unsubscribe()
  },[])
  useEffect(() => { loadPublic() },[])
  useEffect(() => { if(session) loadProfile(); else {setProfile(null);setOrders([])} },[session])
  useEffect(() => { if(profile?.role === 'admin') loadOrders() },[profile])

  async function loadPublic() {
    if(!supabase) return
    const [{data:p,error:pe},{data:s,error:se}] = await Promise.all([
      supabase.from('products').select('*').eq('is_active',true).order('sort_order',{ascending:true}).order('created_at',{ascending:false}),
      supabase.from('store_settings').select('*').limit(1).maybeSingle()
    ])
    if(pe) setError(pe.message); else setProducts(p || [])
    if(!se) setSettings(s)
  }
  async function loadProfile() {
    const {data,error:e} = await supabase.from('profiles').select('id,email,role').eq('id',session.user.id).maybeSingle()
    if(e) setError(e.message); else setProfile(data)
  }
  async function loadOrders() {
    const {data,error:e} = await supabase.from('orders').select('*,order_items(*)').order('created_at',{ascending:false}).limit(100)
    if(e) setError(e.message); else setOrders(data || [])
  }
  const filtered = useMemo(() => products.filter(p => (category==='الكل' || p.category===category) && (p.name+' '+(p.description||'')).toLowerCase().includes(search.toLowerCase())),[products,category,search])
  const total = cart.reduce((sum,item)=>sum+Number(item.price_dzd)*item.quantity,0)
  function notify(text,isError=false){setMessage(isError?'':text);setError(isError?text:'');window.scrollTo({top:0,behavior:'smooth'})}
  function addToCart(p){setCart(old=>{const found=old.find(x=>x.id===p.id);return found?old.map(x=>x.id===p.id?{...x,quantity:Math.min(20,x.quantity+1)}:x):[...old,{...p,quantity:1}]});notify('تمت إضافة المنتج إلى السلة')}
  function changeQty(id,delta){setCart(old=>old.map(x=>x.id===id?{...x,quantity:x.quantity+delta}:x).filter(x=>x.quantity>0))}
  async function authenticate(e){
    e.preventDefault();setBusy(true);setError('');setMessage('')
    const result = authMode==='signup'
      ? await supabase.auth.signUp({email,password,options:{data:{full_name:fullName}}})
      : await supabase.auth.signInWithPassword({email,password})
    setBusy(false)
    if(result.error) notify(result.error.message,true)
    else if(authMode==='signup' && !result.data.session) notify('تم إنشاء الحساب. تحقق من بريدك الإلكتروني لتأكيد التسجيل.')
    else notify('تم تسجيل الدخول بنجاح')
  }
  async function googleLogin(){
    const {error:e}=await supabase.auth.signInWithOAuth({provider:'google',options:{redirectTo:window.location.origin}})
    if(e) notify(e.message,true)
  }
  async function checkout(e){
    e.preventDefault()
    if(!session){setView('account');notify('سجّل الدخول أولاً',true);return}
    if(!cart.length){notify('السلة فارغة',true);return}
    setBusy(true);setError('')
    const items=cart.map(x=>({product_id:x.id,quantity:x.quantity}))
    const {data,error:orderError}=await supabase.rpc('create_store_order',{p_customer_name:fullName.trim(),p_customer_phone:phone.trim(),p_items:items,p_game_player_id:playerId.trim()||null,p_notes:notes.trim()||null,p_payment_method:'baridimob'})
    setBusy(false)
    if(orderError){notify(orderError.message,true);return}
    const orderId=typeof data==='string'?data:(data?.order_id||data?.id)
    if(!orderId){notify('تم استلام استجابة غير متوقعة من إنشاء الطلب. تواصل مع الدعم قبل إعادة المحاولة.',true);return}
    setSelectedOrder({id:orderId,order_number:data?.order_number,total_dzd:data?.total_dzd})
    setCart([]);setView('payment');notify('تم إنشاء الطلب. أكمل بيانات التحويل وإثبات الدفع.')
  }
  async function submitPayment(e){
    e.preventDefault()
    if(!selectedOrder?.id || !proof){notify('اختر صورة أو ملف إثبات الدفع',true);return}
    if(!reference.trim()){notify('أدخل رقم العملية',true);return}
    setBusy(true)
    const ext=(proof.name.split('.').pop()||'jpg').toLowerCase()
    const path=session.user.id+'/'+selectedOrder.id+'/'+Date.now()+'.'+ext
    const {error:upErr}=await supabase.storage.from('payment-proofs').upload(path,proof,{contentType:proof.type,upsert:false})
    if(upErr){setBusy(false);notify(upErr.message,true);return}
    const {error:paymentError}=await supabase.rpc('submit_order_payment',{p_order_id:selectedOrder.id,p_payment_reference:reference.trim(),p_proof_path:path})
    setBusy(false)
    if(paymentError){notify(paymentError.message,true);return}
    setReference('');setProof(null);setSelectedOrder(null);setView('myorders');notify('تم إرسال إثبات الدفع. طلبك الآن قيد المراجعة اليدوية.')
  }
  async function addProduct(e){
    e.preventDefault();setBusy(true)
    const payload={name:newProduct.name.trim(),category:newProduct.category,price_dzd:Number(newProduct.price_dzd),description:newProduct.description.trim(),stock_quantity:Number(newProduct.stock_quantity||0),is_active:true}
    const {error:e2}=await supabase.from('products').insert(payload)
    setBusy(false)
    if(e2) notify(e2.message,true); else {setNewProduct({name:'',category:'PUBG Mobile',price_dzd:'',description:'',stock_quantity:'0'});await loadPublic();notify('تمت إضافة المنتج')}
  }
  async function reviewOrder(order,decision){
    setBusy(true);const {error:e}=await supabase.rpc('admin_review_order_payment',{p_order_id:order.id,p_decision:decision,p_note:adminNote||null});setBusy(false)
    if(e) notify(e.message,true); else {notify(decision==='confirm'?'تم تأكيد الدفع':'تم رفض الدفع');setAdminNote('');loadOrders()}
  }
  async function advanceOrder(order,next){
    setBusy(true);const {error:e}=await supabase.rpc('admin_advance_order_fulfillment',{p_order_id:order.id,p_next_status:next,p_note:adminNote||null});setBusy(false)
    if(e) notify(e.message,true); else {notify('تم تحديث حالة الطلب');setAdminNote('');loadOrders()}
  }
  async function signOut(){await supabase.auth.signOut();setView('store');notify('تم تسجيل الخروج')}
  async function openProof(path){if(!path)return;const {data,error:e}=await supabase.storage.from('payment-proofs').createSignedUrl(path,60);if(e)notify(e.message,true);else window.open(data.signedUrl,'_blank','noopener,noreferrer')}
  if(!supabase) return <main className="setup"><div className="logo">DZ <b>GOLD</b> PRO</div><h1>إعداد الاتصال بقاعدة البيانات</h1><p>أضف متغيري Supabase في إعدادات النشر ثم أعد تحميل الصفحة.</p><code>VITE_SUPABASE_URL</code><code>VITE_SUPABASE_ANON_KEY</code></main>

  return <div className="app">
    <header className="topbar"><button className="icon-btn mobile-toggle" onClick={()=>setMobileMenu(!mobileMenu)}>{mobileMenu?<X/>:<Menu/>}</button><button className="brand" onClick={()=>setView('store')}><span className="brand-mark">DZ</span><span><strong>DZ GOLD <i>PRO</i></strong><small>{settings?.tagline||'وجهتك الرقمية'}</small></span></button>
      <nav className={mobileMenu?'nav open':'nav'}><button onClick={()=>{setView('store');setMobileMenu(false)}}>الرئيسية</button><button onClick={()=>{setView('myorders');setMobileMenu(false)}}>طلباتي</button>{profile?.role==='admin'&&<button onClick={()=>{setView('admin');setMobileMenu(false)}}>لوحة الإدارة</button>}<button onClick={()=>{setView('account');setMobileMenu(false)}}>حسابي</button></nav>
      <div className="head-actions"><button className="cart-button" onClick={()=>setView('cart')}><ShoppingBag size={18}/> السلة <b>{cart.reduce((s,x)=>s+x.quantity,0)}</b></button>{session?<button className="icon-btn" title="تسجيل الخروج" onClick={signOut}><LogOut size={18}/></button>:<button className="login-link" onClick={()=>setView('account')}>دخول</button>}</div>
    </header>
    <main className="container">
      {(message||error)&&<div className={error?'alert error':'alert success'}><span>{error||message}</span><button onClick={()=>{setMessage('');setError('')}}><X size={16}/></button></div>}
      {view==='store'&&<>
        <section className="hero"><div className="hero-copy"><span className="eyebrow"><span className="gold-dot"/> DZ GOLD PRO · المتجر الرقمي الجزائري</span><h1>اشحن لعبتك<br/><em>في خطوات بسيطة</em></h1><p>اختر لعبتك، حدّد الباقة، وأرسل طلبك. الدفع عبر بريدي موب مع مراجعة يدوية قبل تنفيذ الشحن.</p><button className="primary" onClick={()=>document.getElementById('catalog')?.scrollIntoView({behavior:'smooth'})}>ابدأ الشحن <ShoppingBag size={17}/></button><div className="trust"><span><ShieldCheck size={16}/> تحقق يدوي من الدفع</span><span><PackageCheck size={16}/> متابعة حالة الطلب</span><span><RefreshCw size={16}/> دعم ومتابعة</span></div></div><div className="hero-art"><div className="hero-art-glow"/><div className="hero-controller">🎮</div><div className="hero-diamond">💎</div><div className="hero-orbit-label">TOP UP<br/><b>ZONE</b></div></div></section><section className="purchase-steps" aria-label="خطوات الشراء"><div><b>01</b><span>اختر المنتج</span></div><i>›</i><div><b>02</b><span>أدخل بياناتك</span></div><i>›</i><div><b>03</b><span>أرسل الدفع</span></div><i>›</i><div><b>04</b><span>استلم طلبك</span></div></section>
        {settings?.announcement&&<div className="announcement">✦ {settings.announcement}</div>}
        <section id="catalog" className="catalog"><div className="section-heading"><div><span className="eyebrow">كتالوج المتجر</span><h2>اختر لعبتك أو <em>خدمتك</em></h2><p className="section-subtitle">تظهر هنا الباقات التي أضافتها إدارة المتجر فقط.</p></div><label className="search"><Search size={18}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="ابحث عن لعبة أو باقة..."/></label></div>
          <div className="chips">{categories.map(c=><button key={c} className={category===c?'chip active':'chip'} onClick={()=>setCategory(c)}>{c}</button>)}</div>
          <div className="products">{filtered.map(p=><article className="product" key={p.id}><div className="product-art"><span>{p.category==='PUBG Mobile'?'🎮':p.category==='Free Fire'?'💎':p.category==='Flexy'?'📱':p.category==='Razer Gold'?'🟢':'🌐'}</span><small>{p.category}</small><em className="product-tag">متاح للطلب</em></div><div className="product-info"><h3>{p.name}</h3><p>{p.description||'خدمة رقمية متوفرة عبر متجرنا'}</p><div className="product-bottom"><strong>{money(p.price_dzd)}</strong><button aria-label="أضف للسلة" onClick={()=>addToCart(p)}><Plus size={18}/></button></div></div></article>)}</div>
          {!filtered.length&&<div className="empty"><Gamepad2 size={34}/><p>لا توجد منتجات في هذا القسم حالياً.</p></div>}
        </section>
      </>}
      {view==='account'&&<section className="panel narrow"><span className="eyebrow">حسابك في المتجر</span><h2>{authMode==='login'?'مرحباً بعودتك':'إنشاء حساب جديد'}</h2><p className="muted">سجّل الدخول لمتابعة طلباتك وإتمام عمليات الشراء.</p><form onSubmit={authenticate} className="form">{authMode==='signup'&&<label>الاسم الكامل<input required value={fullName} onChange={e=>setFullName(e.target.value)} /></label>}<label>البريد الإلكتروني<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} /></label><label>كلمة المرور<input type="password" minLength="6" required value={password} onChange={e=>setPassword(e.target.value)} /></label><button className="primary wide" disabled={busy}>{busy?'جارٍ المعالجة...':authMode==='login'?'تسجيل الدخول':'إنشاء الحساب'}</button></form><button className="google wide" onClick={googleLogin}>المتابعة باستخدام Google</button><p className="switch">{authMode==='login'?'ليس لديك حساب؟':'لديك حساب بالفعل؟'} <button onClick={()=>setAuthMode(authMode==='login'?'signup':'login')}>{authMode==='login'?'أنشئ حساباً':'تسجيل الدخول'}</button></p></section>}
      {view==='cart'&&<section className="panel"><span className="eyebrow">مراجعة المشتريات</span><h2>سلة التسوق</h2>{!cart.length?<div className="empty">سلتك فارغة حالياً <button className="text-btn" onClick={()=>setView('store')}>تصفح المنتجات</button></div>:<><div className="cart-list">{cart.map(x=><div className="cart-row" key={x.id}><div><b>{x.name}</b><small>{money(x.price_dzd)} للقطعة</small></div><div className="qty"><button onClick={()=>changeQty(x.id,-1)}><Minus size={15}/></button><b>{x.quantity}</b><button onClick={()=>changeQty(x.id,1)}><Plus size={15}/></button></div><strong>{money(x.price_dzd*x.quantity)}</strong><button className="icon-btn danger" onClick={()=>setCart(c=>c.filter(y=>y.id!==x.id))}><Trash2 size={17}/></button></div>)}</div><div className="total-line"><span>الإجمالي</span><strong>{money(total)}</strong></div><form className="form checkout-form" onSubmit={checkout}><h3>بيانات الطلب</h3><div className="two-fields"><label>الاسم الكامل<input required value={fullName} onChange={e=>setFullName(e.target.value)} /></label><label>رقم الهاتف<input required value={phone} onChange={e=>setPhone(e.target.value)} /></label></div><label>معرّف اللاعب / Player ID <small>(إن كان الطلب شحناً)</small><input value={playerId} onChange={e=>setPlayerId(e.target.value)} /></label><label>ملاحظات<textarea value={notes} onChange={e=>setNotes(e.target.value)} rows="2"/></label><button className="primary wide" disabled={busy}>{busy?'جارٍ إنشاء الطلب...':'تأكيد الطلب والمتابعة للدفع'}</button></form></>}</section>}
      {view==='payment'&&<section className="panel narrow"><span className="eyebrow">الدفع عبر BaridiMob</span><h2>إرسال إثبات الدفع</h2><p className="muted">حوّل المبلغ الظاهر في تفاصيل طلبك إلى حساب المتجر، ثم أدخل رقم العملية وارفق الإيصال.</p><div className="payment-box"><span>رقم الطلب: {selectedOrder?.order_number||'—'}</span><strong>المبلغ المطلوب: {money(selectedOrder?.total_dzd)}</strong><span>بيانات التحويل / RIP</span><strong>{settings?.baridimob_rip||'يرجى التواصل مع الدعم لمعرفة بيانات التحويل'}</strong><small>تأكد من اسم المستفيد قبل التحويل.</small></div><form className="form" onSubmit={submitPayment}><label>رقم العملية / Référence<input required minLength="3" maxLength="120" value={reference} onChange={e=>setReference(e.target.value)} /></label><label>إثبات الدفع (صورة أو PDF)<input required type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={e=>setProof(e.target.files?.[0]||null)}/></label><button className="primary wide" disabled={busy||!proof}>{busy?'جارٍ إرسال الإثبات...':'إرسال الإثبات للمراجعة'}</button></form><p className="fine-print">لن يتم تنفيذ الطلب قبل التحقق الفعلي من وصول المبلغ.</p></section>}
      {view==='myorders'&&<section className="panel"><div className="section-heading"><div><span className="eyebrow">سجل المشتريات</span><h2>طلباتي</h2></div><button className="secondary" onClick={()=>{loadOrders();notify('تم تحديث القائمة')}}><RefreshCw size={16}/> تحديث</button></div>{!session?<p className="muted">سجّل الدخول لعرض طلباتك.</p>:<CustomerOrders supabase={supabase} userId={session.user.id} onPay={o=>{setSelectedOrder(o);setView('payment')}}/>}</section>}
      {view==='admin'&&profile?.role==='admin'&&<section className="panel"><div className="section-heading"><div><span className="eyebrow">إدارة المتجر</span><h2>لوحة التحكم</h2></div><button className="secondary" onClick={()=>{loadOrders();loadPublic()}}><RefreshCw size={16}/> تحديث</button></div><div className="admin-grid"><div className="admin-card"><h3>إضافة منتج</h3><form className="form" onSubmit={addProduct}><label>اسم المنتج<input required value={newProduct.name} onChange={e=>setNewProduct({...newProduct,name:e.target.value})}/></label><label>التصنيف<select value={newProduct.category} onChange={e=>setNewProduct({...newProduct,category:e.target.value})}>{categories.slice(1).map(c=><option key={c}>{c}</option>)}</select></label><label>السعر بالدينار<input required type="number" min="0" step="1" value={newProduct.price_dzd} onChange={e=>setNewProduct({...newProduct,price_dzd:e.target.value})}/></label><label>الكمية<input type="number" min="0" value={newProduct.stock_quantity} onChange={e=>setNewProduct({...newProduct,stock_quantity:e.target.value})}/></label><label>الوصف<textarea value={newProduct.description} onChange={e=>setNewProduct({...newProduct,description:e.target.value})}/></label><button className="primary wide" disabled={busy}>إضافة المنتج</button></form></div><div className="admin-card"><h3>الطلبات ({orders.length})</h3><label>ملاحظة إدارية<input value={adminNote} onChange={e=>setAdminNote(e.target.value)} placeholder="اختياري"/></label><div className="orders">{orders.map(o=><div className="order" key={o.id}><div className="order-head"><b>{o.order_number||o.id.slice(0,8)}</b><span className={'status '+o.status}>{statusLabels[o.status]||o.status}</span></div><p>{o.customer_name} · {o.customer_phone}</p><strong>{money(o.total_dzd)}</strong><small>رقم العملية: {o.payment_reference||'—'}</small>{o.proof_path&&<button className="secondary" onClick={()=>openProof(o.proof_path)}>عرض إثبات الدفع</button>}<small>المنتجات: {(o.order_items||[]).map(i=>i.product_name+' × '+i.quantity).join('، ')}</small><div className="order-actions">{o.status==='payment_submitted'&&<><button className="approve" disabled={busy} onClick={()=>reviewOrder(o,'confirm')}>تأكيد الدفع</button><button className="reject" disabled={busy} onClick={()=>reviewOrder(o,'reject')}>رفض</button></>}{o.status==='paid'&&<button className="approve" disabled={busy} onClick={()=>advanceOrder(o,'processing')}>بدء التنفيذ</button>}{o.status==='processing'&&<button className="approve" disabled={busy} onClick={()=>advanceOrder(o,'completed')}>تأكيد التسليم</button>}</div></div>)}</div></div></div></section>}
      {view==='admin'&&profile?.role!=='admin'&&<section className="panel narrow"><h2>غير مصرح</h2><p>هذه الصفحة مخصصة لإدارة المتجر.</p></section>}
    </main>
    <footer><div className="footer-brand">DZ GOLD <i>PRO</i></div><p>وجهتك الرقمية في الجزائر</p><small>© {new Date().getFullYear()} DZ GOLD PRO. جميع الحقوق محفوظة.</small></footer>
  </div>
}

function CustomerOrders({supabase,userId,onPay}){
  const [rows,setRows]=useState([]),[loading,setLoading]=useState(true)
  useEffect(()=>{let active=true;supabase.from('orders').select('*,order_items(*)').eq('user_id',userId).order('created_at',{ascending:false}).then(({data})=>{if(active)setRows(data||[]);setLoading(false)});return()=>{active=false}},[supabase,userId])
  if(loading)return <p className="muted">جارٍ تحميل الطلبات...</p>
  if(!rows.length)return <div className="empty">لا توجد طلبات حتى الآن.</div>
  return <div className="orders">{rows.map(o=><article className="order" key={o.id}><div className="order-head"><b>{o.order_number||o.id.slice(0,8)}</b><span className={'status '+o.status}>{statusLabels[o.status]||o.status}</span></div><p>{new Date(o.created_at).toLocaleString('ar-DZ')}</p><strong>{money(o.total_dzd)}</strong><small>{(o.order_items||[]).map(i=>i.product_name+' × '+i.quantity).join('، ')}</small>{o.status==='pending_payment'&&<button className="primary" onClick={()=>onPay(o)}>إرسال إثبات الدفع</button>}</article>)}</div>
}

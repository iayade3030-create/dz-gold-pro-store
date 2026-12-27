import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './style.css'

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }
  static getDerivedStateFromError(error) {
    return { error }
  }
  componentDidCatch(error, info) {
    console.error('DZ GOLD PRO render error:', error, info)
  }
  render() {
    if (this.state.error) {
      return (
        <main dir="rtl" style={{minHeight:'100vh',background:'#090909',color:'#f5f1e8',padding:'28px',boxSizing:'border-box',fontFamily:'Arial,sans-serif'}}>
          <section style={{maxWidth:650,margin:'8vh auto',padding:24,border:'1px solid #8c6c2d',borderRadius:16,background:'#14120d'}}>
            <h1 style={{color:'#e0bb64'}}>DZ GOLD PRO</h1>
            <h2>تعذر تشغيل واجهة المتجر</h2>
            <p>ظهر خطأ أثناء تشغيل الصفحة. أرسل نص الخطأ التالي للدعم:</p>
            <pre dir="ltr" style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',background:'#080808',padding:14,borderRadius:8,color:'#ffb4a9'}}>{String(this.state.error?.message || this.state.error)}</pre>
            <button onClick={() => window.location.reload()} style={{padding:'12px 20px',border:0,borderRadius:8,background:'#e0bb64',color:'#090909',fontWeight:700}}>إعادة المحاولة</button>
          </section>
        </main>
      )
    }
    return this.props.children
  }
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppErrorBoundary><App /></AppErrorBoundary>
  </React.StrictMode>
)

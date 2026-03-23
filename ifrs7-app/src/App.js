import { useState, useRef, useCallback, useEffect } from "react";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  AreaChart, Area, RadarChart, Radar, PolarGrid, PolarAngleAxis,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from "recharts";

// ─── THEME ────────────────────────────────────────────────────────────────────
const C = {
  gold:"#F4845F", navy:"#F7F8FC", navyMid:"#FFFFFF",
  tealLight:"#4CC9F0", red:"#E74C3C", green:"#27AE60", amber:"#F39C12",
  text:"#2D3436", textMuted:"#8E99A4", border:"#EAEDF3", purple:"#6C5CE7",
  sidebar:"#1E1E2D", sidebarText:"#A2A5B9", sidebarActive:"#F4845F",
};
const STAGE_COLORS = { "Stage 1":C.green, "Stage 2":C.amber, "Stage 3":C.red, "N/A":C.textMuted };
const CHART_COLORS = [C.gold, C.tealLight, C.red, C.amber, C.green, "#8B5CF6", "#EC4899"];

// ─── DEFAULT RULES ─────────────────────────────────────────────────────────────
const DEFAULT_RULES = {
  ecl: {
    stage2DaysPastDue: 30,
    stage3DaysPastDue: 90,
    lowCreditRiskRating: "BBB-",
    writeOffThreshold: 100,
    collectiveBasisGrouping: "product_type",
    forwardLookingPeriod: 12,
    macroFactors: ["GDP Growth", "Unemployment Rate", "Property Index"],
    rebuttablePresumption: true,
  },
  fairValue: {
    level1Types: ["Bond", "Equity"],
    level2Types: ["Derivative"],
    level3Types: [],
    valuationTechniqueLevel2: "Market Comparable",
    dayOneGainRecognition: false,
    fairValueOptionThreshold: 5,
  },
  marketRisk: {
    irScenarios: [200, 100, 50],
    fxSensitivityPct: 10,
    varConfidence: 99,
    varHoldingPeriod: 1,
    useVarMethod: false,
    commodityRiskIncluded: false,
  },
  liquidity: {
    maturityBands: ["< 1 Month", "1-3 Months", "3-12 Months", "1-5 Years", "> 5 Years"],
    demandDepositTreatment: "earliest",
    grossOrNet: "gross",
    lcrTarget: 100,
    nsfrTarget: 100,
  },
  hedge: {
    effectivenessMin: 80,
    effectivenessMax: 125,
    hedgeRatioTolerance: 5,
    riskComponentsAllowed: true,
    dynamicHedgingAllowed: true,
    rebalancingAllowed: true,
  },
  concentration: {
    singleCounterpartyLimit: 10,
    sectorLimit: 25,
    geographyLimit: 30,
    ratingThresholdWatch: "BB",
  },
};

// ─── DEFAULT DATA ─────────────────────────────────────────────────────────────
const DEFAULT_INSTRUMENTS = [
  { id:"FI001", name:"Corporate Loan - Nexus Corp",    type:"Loan",       category:"Amortised Cost", currency:"USD", nominalValue:45000000,  carryingAmount:44200000,  fairValue:43800000,  stage:"Stage 1", ecl:220000,  rating:"BBB", maturity:"2027-06-30", sector:"Manufacturing", daysPastDue:0  },
  { id:"FI002", name:"Sovereign Bond - US Treasury",   type:"Bond",       category:"FVOCI",          currency:"USD", nominalValue:80000000,  carryingAmount:81500000,  fairValue:81500000,  stage:"Stage 1", ecl:40000,   rating:"AAA", maturity:"2029-03-15", sector:"Government",    daysPastDue:0  },
  { id:"FI003", name:"Corporate Bond - TechAlpha Ltd", type:"Bond",       category:"FVTPL",          currency:"EUR", nominalValue:25000000,  carryingAmount:24100000,  fairValue:24100000,  stage:"Stage 2", ecl:960000,  rating:"BB",  maturity:"2026-09-01", sector:"Technology",    daysPastDue:45 },
  { id:"FI004", name:"Retail Mortgage Portfolio",      type:"Mortgage",   category:"Amortised Cost", currency:"GBP", nominalValue:120000000, carryingAmount:118500000, fairValue:117200000, stage:"Stage 1", ecl:594000,  rating:"A",   maturity:"2035-01-01", sector:"Real Estate",   daysPastDue:0  },
  { id:"FI005", name:"SME Loan - Atlas Group",         type:"Loan",       category:"Amortised Cost", currency:"USD", nominalValue:18000000,  carryingAmount:17200000,  fairValue:16800000,  stage:"Stage 2", ecl:1720000, rating:"B+",  maturity:"2026-04-30", sector:"Retail",        daysPastDue:38 },
  { id:"FI006", name:"Interest Rate Swap",             type:"Derivative", category:"FVTPL",          currency:"USD", nominalValue:50000000,  carryingAmount:1200000,   fairValue:1200000,   stage:"N/A",     ecl:0,       rating:"N/A", maturity:"2028-12-31", sector:"Financial",     daysPastDue:0  },
  { id:"FI007", name:"FX Forward - EUR/USD",           type:"Derivative", category:"FVTPL",          currency:"EUR", nominalValue:30000000,  carryingAmount:-450000,   fairValue:-450000,   stage:"N/A",     ecl:0,       rating:"N/A", maturity:"2025-06-30", sector:"Financial",     daysPastDue:0  },
  { id:"FI008", name:"Infrastructure Project Loan",    type:"Loan",       category:"Amortised Cost", currency:"USD", nominalValue:65000000,  carryingAmount:63800000,  fairValue:62500000,  stage:"Stage 1", ecl:319000,  rating:"A-",  maturity:"2032-12-31", sector:"Infrastructure",daysPastDue:0  },
  { id:"FI009", name:"Credit Card Receivables",        type:"Receivable", category:"Amortised Cost", currency:"USD", nominalValue:22000000,  carryingAmount:20900000,  fairValue:20500000,  stage:"Stage 3", ecl:6270000, rating:"CCC", maturity:"2025-12-31", sector:"Consumer",      daysPastDue:120},
  { id:"FI010", name:"Equity Investment - FinTech Co", type:"Equity",     category:"FVOCI",          currency:"USD", nominalValue:10000000,  carryingAmount:13500000,  fairValue:13500000,  stage:"N/A",     ecl:0,       rating:"N/A", maturity:"N/A",        sector:"Technology",    daysPastDue:0  },
  { id:"FI011", name:"Asset-Backed Securities",        type:"Bond",       category:"FVOCI",          currency:"USD", nominalValue:35000000,  carryingAmount:34200000,  fairValue:34200000,  stage:"Stage 1", ecl:171000,  rating:"AA",  maturity:"2030-06-30", sector:"Structured",    daysPastDue:0  },
  { id:"FI012", name:"Commercial Real Estate Loan",    type:"Loan",       category:"Amortised Cost", currency:"GBP", nominalValue:40000000,  carryingAmount:38700000,  fairValue:37200000,  stage:"Stage 2", ecl:3870000, rating:"BB+", maturity:"2028-09-30", sector:"Real Estate",   daysPastDue:55 },
];
const DEFAULT_ECL=[{period:"Q1 2023",stage1:890,stage2:4200,stage3:5100,total:10190},{period:"Q2 2023",stage1:920,stage2:4500,stage3:5400,total:10820},{period:"Q3 2023",stage1:870,stage2:4800,stage3:5800,total:11470},{period:"Q4 2023",stage1:950,stage2:5100,stage3:6200,total:12250},{period:"Q1 2024",stage1:1010,stage2:5400,stage3:6100,total:12510},{period:"Q2 2024",stage1:1080,stage2:5800,stage3:6400,total:13280},{period:"Q3 2024",stage1:1100,stage2:6100,stage3:6300,total:13500},{period:"Q4 2024",stage1:1344,stage2:6590,stage3:6270,total:14204}];
const DEFAULT_LIQUIDITY=[{band:"< 1 Month",assets:85000,liabilities:92000},{band:"1-3 Months",assets:62000,liabilities:74000},{band:"3-12 Months",assets:110000,liabilities:98000},{band:"1-5 Years",assets:245000,liabilities:180000},{band:"> 5 Years",assets:310000,liabilities:120000}];
const DEFAULT_MARKET=[{scenario:"+200bps",interestPnL:-18500,fxPnL:-2100},{scenario:"+100bps",interestPnL:-9200,fxPnL:-1050},{scenario:"+50bps",interestPnL:-4600,fxPnL:-525},{scenario:"Base",interestPnL:0,fxPnL:0},{scenario:"-50bps",interestPnL:4600,fxPnL:525},{scenario:"-100bps",interestPnL:9200,fxPnL:1050},{scenario:"-200bps",interestPnL:18500,fxPnL:2100}];
const DEFAULT_HEDGE=[{name:"Fair Value Hedges",nominal:50000,effectiveness:98.2,pnlImpact:1200},{name:"Cash Flow Hedges",nominal:30000,effectiveness:96.5,pnlImpact:-450},{name:"Net Investment Hedges",nominal:15000,effectiveness:99.1,pnlImpact:320}];

// ─── CSV TEMPLATES ─────────────────────────────────────────────────────────────
const TEMPLATES = {
  financial_instruments:{label:"Financial Instruments",filename:"financial_instruments_template.csv",headers:["id","name","type","category","currency","nominalValue","carryingAmount","fairValue","stage","ecl","rating","maturity","sector","daysPastDue"],sample:[["FI001","Corporate Loan","Loan","Amortised Cost","USD","45000000","44200000","43800000","Stage 1","220000","BBB","2027-06-30","Manufacturing","0"]]},
  ecl_trend:{label:"ECL Trend",filename:"ecl_trend_template.csv",headers:["period","stage1","stage2","stage3","total"],sample:[["Q1 2023","890","4200","5100","10190"]]},
  liquidity_maturity:{label:"Liquidity Maturity",filename:"liquidity_maturity_template.csv",headers:["band","assets","liabilities"],sample:[["< 1 Month","85000","92000"]]},
  market_risk:{label:"Market Risk",filename:"market_risk_template.csv",headers:["scenario","interestPnL","fxPnL"],sample:[["+200bps","-18500","-2100"],["Base","0","0"]]},
  hedge_data:{label:"Hedge Accounting",filename:"hedge_data_template.csv",headers:["name","nominal","effectiveness","pnlImpact"],sample:[["Fair Value Hedges","50000","98.2","1200"]]},
};

const parseCSV=(text)=>{const lines=text.trim().split(/\r?\n/);if(lines.length<2)return{headers:[],rows:[]};const headers=lines[0].split(",").map(h=>h.trim().replace(/^"|"$/g,""));const rows=lines.slice(1).map(line=>{const vals=line.split(",").map(v=>v.trim().replace(/^"|"$/g,""));const obj={};headers.forEach((h,i)=>{obj[h]=vals[i]??"";});return obj;}).filter(r=>Object.values(r).some(v=>v!==""));return{headers,rows};};
const castInstruments=r=>r.map(x=>({id:x.id||"",name:x.name||"",type:x.type||"",category:x.category||"",currency:x.currency||"USD",sector:x.sector||"",nominalValue:parseFloat(x.nominalValue)||0,carryingAmount:parseFloat(x.carryingAmount)||0,fairValue:parseFloat(x.fairValue)||0,ecl:parseFloat(x.ecl)||0,stage:x.stage||"N/A",rating:x.rating||"N/A",maturity:x.maturity||"N/A",daysPastDue:parseFloat(x.daysPastDue)||0}));
const castECL=r=>r.map(x=>({period:x.period,stage1:parseFloat(x.stage1)||0,stage2:parseFloat(x.stage2)||0,stage3:parseFloat(x.stage3)||0,total:parseFloat(x.total)||0}));
const castLiquidity=r=>r.map(x=>({band:x.band,assets:parseFloat(x.assets)||0,liabilities:parseFloat(x.liabilities)||0}));
const castMarket=r=>r.map(x=>({scenario:x.scenario,interestPnL:parseFloat(x.interestPnL)||0,fxPnL:parseFloat(x.fxPnL)||0}));
const castHedge=r=>r.map(x=>({name:x.name,nominal:parseFloat(x.nominal)||0,effectiveness:parseFloat(x.effectiveness)||0,pnlImpact:parseFloat(x.pnlImpact)||0}));
const downloadTemplate=(key)=>{const t=TEMPLATES[key];const csv=[t.headers.join(","),...t.sample.map(r=>r.join(","))].join("\n");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download=t.filename;a.click();};

// ─── RULE ENGINE — applies rules to instruments ─────────────────────────────
const applyRules=(instruments,rules)=>{
  return instruments.map(f=>{
    if(f.stage==="N/A") return f;
    let computedStage=f.stage;
    // ECL staging based on days past due rules
    if(f.daysPastDue>=rules.ecl.stage3DaysPastDue) computedStage="Stage 3";
    else if(f.daysPastDue>=rules.ecl.stage2DaysPastDue) computedStage="Stage 2";
    else computedStage="Stage 1";
    // Fair value level based on type rules
    const fvLevel=rules.fairValue.level1Types.includes(f.type)?"Level 1":rules.fairValue.level2Types.includes(f.type)?"Level 2":"Level 3";
    return {...f,computedStage,fvLevel};
  });
};

// ─── FORMATTERS ───────────────────────────────────────────────────────────────
const fmt=n=>{const a=Math.abs(n);return a>=1e9?`$${(n/1e9).toFixed(2)}B`:a>=1e6?`$${(n/1e6).toFixed(1)}M`:a>=1e3?`$${(n/1e3).toFixed(0)}K`:`$${n}`;};
const fmtNum=n=>Number(n).toLocaleString();
const pct=n=>`${Number(n).toFixed(1)}%`;

// ─── SHARED UI ─────────────────────────────────────────────────────────────────
const Card=({children,style={}})=><div style={{background:C.navyMid,border:`1px solid ${C.border}`,borderRadius:12,padding:24,boxShadow:"0 2px 8px rgba(0,0,0,0.04)",...style}}>{children}</div>;
const SectionTitle=({children,sub})=><div style={{marginBottom:24}}><h2 style={{color:C.text,fontFamily:"'DM Sans',sans-serif",fontSize:22,fontWeight:700,margin:0}}>{children}</h2>{sub&&<p style={{color:C.textMuted,fontSize:13,margin:"4px 0 0"}}>{sub}</p>}</div>;
const KpiCard=({label,value,sub,color=C.gold,icon})=><Card style={{padding:"20px 24px",borderLeft:`3px solid ${color}`}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}><div><div style={{color:C.textMuted,fontSize:11,textTransform:"uppercase",letterSpacing:1.2,marginBottom:8}}>{label}</div><div style={{color:C.text,fontSize:24,fontWeight:700,fontFamily:"'DM Sans',sans-serif"}}>{value}</div>{sub&&<div style={{color:C.textMuted,fontSize:11,marginTop:6}}>{sub}</div>}</div>{icon&&<div style={{fontSize:26,opacity:0.55}}>{icon}</div>}</div></Card>;
const Badge=({children,color})=><span style={{background:`${color}22`,color,border:`1px solid ${color}44`,borderRadius:20,padding:"2px 10px",fontSize:11,fontWeight:600}}>{children}</span>;
const Tab=({active,onClick,children})=><button onClick={onClick} style={{background:active?C.gold:"transparent",color:active?"#FFFFFF":C.textMuted,border:`1px solid ${active?C.gold:C.border}`,borderRadius:6,padding:"8px 18px",fontSize:13,fontWeight:600,cursor:"pointer",whiteSpace:"nowrap",fontFamily:"inherit"}}>{children}</button>;
const TH=({children,right})=><th style={{color:C.textMuted,fontWeight:600,padding:"9px 12px",textAlign:right?"right":"left",fontSize:10,textTransform:"uppercase",letterSpacing:0.8,whiteSpace:"nowrap"}}>{children}</th>;
const TD=({children,style={}})=><td style={{padding:"10px 12px",fontSize:12,...style}}>{children}</td>;
const Tip=({active,payload,label})=>{if(!active||!payload?.length)return null;return<div style={{background:"#FFFFFF",border:`1px solid ${C.border}`,borderRadius:8,padding:"10px 14px",boxShadow:"0 4px 12px rgba(0,0,0,0.08)"}}><p style={{color:C.gold,fontSize:12,margin:"0 0 6px",fontWeight:600}}>{label}</p>{payload.map((p,i)=><p key={i} style={{color:p.color||C.text,fontSize:12,margin:"2px 0"}}>{p.name}: {typeof p.value==="number"&&Math.abs(p.value)>100?fmt(p.value):p.value}</p>)}</div>;};

// ─── RULES ENGINE PAGE ─────────────────────────────────────────────────────────
const RulesPage = ({ rules, setRules, onSave }) => {
  const [draft, setDraft] = useState(JSON.parse(JSON.stringify(rules)));
  const [activeSection, setActiveSection] = useState("ecl");
  const [saved, setSaved] = useState(false);
  const [changes, setChanges] = useState([]);

  const update = (section, field, value) => {
    const prev = draft[section][field];
    setDraft(d => ({ ...d, [section]: { ...d[section], [field]: value } }));
    const label = `${section.toUpperCase()} › ${field}`;
    setChanges(c => {
      const existing = c.findIndex(x => x.label === label);
      if (existing >= 0) { const n=[...c]; n[existing]={label,from:prev,to:value}; return n; }
      return [...c, { label, from: prev, to: value }];
    });
  };

  const handleSave = () => {
    setRules(draft);
    onSave(draft);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleReset = () => {
    setDraft(JSON.parse(JSON.stringify(DEFAULT_RULES)));
    setChanges([]);
  };

  const SECTIONS = [
    { id:"ecl",           label:"ECL Staging",        icon:"🔴", ref:"§35A–35N", color:C.red    },
    { id:"fairValue",     label:"Fair Value",          icon:"⚖️",  ref:"§25–29",   color:C.gold   },
    { id:"marketRisk",    label:"Market Risk",         icon:"📈", ref:"§40–42",   color:C.purple },
    { id:"liquidity",     label:"Liquidity",           icon:"💧", ref:"§39",      color:C.tealLight },
    { id:"hedge",         label:"Hedge Accounting",    icon:"🔗", ref:"§21A–24G", color:C.green  },
    { id:"concentration", label:"Concentration Limits",icon:"🎯", ref:"§34(c)",   color:C.amber  },
  ];

  const inp = (section, field, type="number", min, max, step=1) => (
    <input
      type={type} value={draft[section][field]}
      min={min} max={max} step={step}
      onChange={e => update(section, field, type==="number" ? parseFloat(e.target.value) : e.target.value)}
      style={{ background:"#FFFFFF", border:`1px solid ${C.border}`, color:C.text, borderRadius:6, padding:"7px 12px", fontSize:13, width:"100%", fontFamily:"inherit", outline:"none" }}
    />
  );

  const toggle = (section, field) => (
    <div onClick={() => update(section, field, !draft[section][field])}
      style={{ width:44, height:24, borderRadius:12, background:draft[section][field]?C.green:C.border, cursor:"pointer", position:"relative", transition:"background 0.2s", flexShrink:0 }}>
      <div style={{ width:18, height:18, borderRadius:"50%", background:"#fff", position:"absolute", top:3, left:draft[section][field]?23:3, transition:"left 0.2s" }}/>
    </div>
  );

  const Row = ({ label, sub, children }) => (
    <div style={{ display:"grid", gridTemplateColumns:"1fr auto", alignItems:"center", gap:20, padding:"14px 0", borderBottom:`1px solid ${C.border}22` }}>
      <div><div style={{ color:C.text, fontSize:13, fontWeight:500 }}>{label}</div>{sub&&<div style={{ color:C.textMuted, fontSize:11, marginTop:2 }}>{sub}</div>}</div>
      <div style={{ minWidth:160 }}>{children}</div>
    </div>
  );

  const renderSection = () => {
    switch(activeSection) {
      case "ecl": return (
        <div>
          <div style={{ background:`${C.red}11`, border:`1px solid ${C.red}33`, borderRadius:8, padding:"12px 16px", marginBottom:20 }}>
            <div style={{ color:C.red, fontWeight:700, fontSize:12, marginBottom:4 }}>IFRS 7 §35F–35G | IFRS 9 §5.5 — ECL Staging Rules</div>
            <div style={{ color:C.textMuted, fontSize:12 }}>These thresholds determine how financial instruments are classified into Stage 1, 2, or 3. Changes here will immediately re-classify instruments in all dashboards.</div>
          </div>
          <Row label="Stage 2 Trigger — Days Past Due" sub="IFRS 9 §5.5.11 — rebuttable presumption. Default: 30 days.">
            {inp("ecl","stage2DaysPastDue","number",1,89)}
          </Row>
          <Row label="Stage 3 Trigger — Days Past Due" sub="Definition of credit-impaired / default. Default: 90 days.">
            {inp("ecl","stage3DaysPastDue","number",30,365)}
          </Row>
          <Row label="Low Credit Risk Rating Threshold" sub="IFRS 9 §5.5.10 — instruments at or above this grade are considered low credit risk (Stage 1).">
            <select value={draft.ecl.lowCreditRiskRating} onChange={e=>update("ecl","lowCreditRiskRating",e.target.value)} style={{ background:"#FFFFFF", border:`1px solid ${C.border}`, color:C.text, borderRadius:6, padding:"7px 12px", fontSize:13, width:"100%", fontFamily:"inherit" }}>
              {["AAA","AA","A","BBB+","BBB","BBB-","BB+","BB"].map(r=><option key={r} value={r}>{r}</option>)}
            </select>
          </Row>
          <Row label="Write-Off Threshold (% of Carrying Amount)" sub="IFRS 7 §35F(e) — minimum loss expected before write-off is triggered.">
            {inp("ecl","writeOffThreshold","number",50,100)}
          </Row>
          <Row label="Forward-Looking Period (months)" sub="IFRS 7 §35G(b) — period over which macroeconomic forecasts are applied.">
            {inp("ecl","forwardLookingPeriod","number",3,60)}
          </Row>
          <Row label="Apply Rebuttable Presumption (30/90 days)" sub="IFRS 9 §5.5.11 — if disabled, bank uses qualitative criteria only.">
            {toggle("ecl","rebuttablePresumption")}
          </Row>
          <div style={{ marginTop:20, padding:"14px 16px", background:`${C.gold}11`, borderRadius:8, border:`1px solid ${C.gold}33` }}>
            <div style={{ color:C.gold, fontSize:12, fontWeight:700, marginBottom:8 }}>📊 Live Impact Preview</div>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:12 }}>
              {["Stage 1","Stage 2","Stage 3"].map(s=>{
                const count = DEFAULT_INSTRUMENTS.filter(f=>{
                  if(f.stage==="N/A") return false;
                  if(f.daysPastDue>=draft.ecl.stage3DaysPastDue) return s==="Stage 3";
                  if(f.daysPastDue>=draft.ecl.stage2DaysPastDue) return s==="Stage 2";
                  return s==="Stage 1";
                }).length;
                return <div key={s} style={{ textAlign:"center", background:`#F0F1F8`, borderRadius:8, padding:12 }}>
                  <div style={{ color:STAGE_COLORS[s], fontSize:20, fontWeight:700 }}>{count}</div>
                  <div style={{ color:C.textMuted, fontSize:11 }}>{s} instruments</div>
                </div>;
              })}
            </div>
          </div>
        </div>
      );

      case "fairValue": return (
        <div>
          <div style={{ background:`${C.gold}11`, border:`1px solid ${C.gold}33`, borderRadius:8, padding:"12px 16px", marginBottom:20 }}>
            <div style={{ color:C.gold, fontWeight:700, fontSize:12, marginBottom:4 }}>IFRS 7 §25–29 — Fair Value Hierarchy Rules</div>
            <div style={{ color:C.textMuted, fontSize:12 }}>Controls how instruments are classified into fair value levels. Level 1 uses quoted prices, Level 2 uses observable inputs, Level 3 uses unobservable inputs.</div>
          </div>
          <Row label="Level 1 Instrument Types" sub="IFRS 13 — instruments measured using quoted prices in active markets.">
            <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
              {["Loan","Bond","Mortgage","Derivative","Equity","Receivable"].map(t=>(
                <div key={t} onClick={()=>{const cur=draft.fairValue.level1Types;const updated=cur.includes(t)?cur.filter(x=>x!==t):[...cur,t];update("fairValue","level1Types",updated);}}
                  style={{ padding:"4px 12px", borderRadius:20, border:`1px solid ${draft.fairValue.level1Types.includes(t)?C.green:C.border}`, background:draft.fairValue.level1Types.includes(t)?`${C.green}22`:"transparent", color:draft.fairValue.level1Types.includes(t)?C.green:C.textMuted, fontSize:12, cursor:"pointer" }}>
                  {t}
                </div>
              ))}
            </div>
          </Row>
          <Row label="Level 2 Instrument Types" sub="Observable market inputs — typically OTC derivatives, less liquid bonds.">
            <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
              {["Loan","Bond","Mortgage","Derivative","Equity","Receivable"].map(t=>(
                <div key={t} onClick={()=>{const cur=draft.fairValue.level2Types;const updated=cur.includes(t)?cur.filter(x=>x!==t):[...cur,t];update("fairValue","level2Types",updated);}}
                  style={{ padding:"4px 12px", borderRadius:20, border:`1px solid ${draft.fairValue.level2Types.includes(t)?C.amber:C.border}`, background:draft.fairValue.level2Types.includes(t)?`${C.amber}22`:"transparent", color:draft.fairValue.level2Types.includes(t)?C.amber:C.textMuted, fontSize:12, cursor:"pointer" }}>
                  {t}
                </div>
              ))}
            </div>
          </Row>
          <Row label="Valuation Technique for Level 2" sub="IFRS 7 §27A — describe method used for Level 2 measurement.">
            <select value={draft.fairValue.valuationTechniqueLevel2} onChange={e=>update("fairValue","valuationTechniqueLevel2",e.target.value)} style={{ background:"#FFFFFF", border:`1px solid ${C.border}`, color:C.text, borderRadius:6, padding:"7px 12px", fontSize:13, width:"100%", fontFamily:"inherit" }}>
              {["Market Comparable","Discounted Cash Flow","Black-Scholes","Monte Carlo","Present Value"].map(v=><option key={v} value={v}>{v}</option>)}
            </select>
          </Row>
          <Row label="Fair Value Option Threshold (%)" sub="IFRS 7 §9 — minimum % reduction in accounting mismatch to justify FVO designation.">
            {inp("fairValue","fairValueOptionThreshold","number",1,20)}
          </Row>
          <Row label="Recognise Day-One Gain/Loss" sub="IFRS 7 §28 — if enabled, day-one P&L is recognised immediately; otherwise deferred.">
            {toggle("fairValue","dayOneGainRecognition")}
          </Row>
        </div>
      );

      case "marketRisk": return (
        <div>
          <div style={{ background:`${C.purple}11`, border:`1px solid ${C.purple}33`, borderRadius:8, padding:"12px 16px", marginBottom:20 }}>
            <div style={{ color:C.purple, fontWeight:700, fontSize:12, marginBottom:4 }}>IFRS 7 §40–42 — Market Risk Sensitivity Rules</div>
            <div style={{ color:C.textMuted, fontSize:12 }}>Define "reasonably possible" stress scenarios for interest rate and FX risk. Dashboard charts update dynamically based on these settings.</div>
          </div>
          <Row label="Interest Rate Shock — Large (bps)" sub="IFRS 7 §40(a) — maximum reasonably possible rate move. Default: 200bps.">
            {inp("marketRisk","irScenarios",undefined,undefined,undefined,undefined)}
            <input type="number" value={draft.marketRisk.irScenarios[0]} min={50} max={500} step={25}
              onChange={e=>{const v=parseFloat(e.target.value);update("marketRisk","irScenarios",[v,Math.round(v/2),Math.round(v/4)]);}}
              style={{ background:"#FFFFFF", border:`1px solid ${C.border}`, color:C.text, borderRadius:6, padding:"7px 12px", fontSize:13, width:"100%", fontFamily:"inherit" }}/>
          </Row>
          <Row label="Derived Scenarios" sub="Medium and small scenarios are auto-calculated as 50% and 25% of the large scenario.">
            <div style={{ display:"flex", gap:8 }}>
              {draft.marketRisk.irScenarios.map((v,i)=>(
                <div key={i} style={{ flex:1, textAlign:"center", background:`#F0F1F8`, borderRadius:6, padding:"8px 4px" }}>
                  <div style={{ color:C.gold, fontWeight:700, fontSize:14 }}>±{v}</div>
                  <div style={{ color:C.textMuted, fontSize:10 }}>bps</div>
                </div>
              ))}
            </div>
          </Row>
          <Row label="FX Sensitivity (% move)" sub="IFRS 7 §40(a) — reasonably possible FX rate change used in sensitivity analysis.">
            {inp("marketRisk","fxSensitivityPct","number",1,30)}
          </Row>
          <Row label="VaR Confidence Level (%)" sub="IFRS 7 §41 — confidence level for Value-at-Risk model. Typically 95% or 99%.">
            <select value={draft.marketRisk.varConfidence} onChange={e=>update("marketRisk","varConfidence",parseFloat(e.target.value))} style={{ background:"#FFFFFF", border:`1px solid ${C.border}`, color:C.text, borderRadius:6, padding:"7px 12px", fontSize:13, width:"100%", fontFamily:"inherit" }}>
              {[90,95,97.5,99,99.9].map(v=><option key={v} value={v}>{v}%</option>)}
            </select>
          </Row>
          <Row label="VaR Holding Period (days)" sub="IFRS 7 §41 — holding period assumption for VaR calculation.">
            <select value={draft.marketRisk.varHoldingPeriod} onChange={e=>update("marketRisk","varHoldingPeriod",parseFloat(e.target.value))} style={{ background:"#FFFFFF", border:`1px solid ${C.border}`, color:C.text, borderRadius:6, padding:"7px 12px", fontSize:13, width:"100%", fontFamily:"inherit" }}>
              {[1,5,10,20].map(v=><option key={v} value={v}>{v} day{v>1?"s":""}</option>)}
            </select>
          </Row>
          <Row label="Use VaR as Primary Method" sub="IFRS 7 §41 — if enabled, VaR replaces standard sensitivity table as primary disclosure.">
            {toggle("marketRisk","useVarMethod")}
          </Row>
          <Row label="Include Commodity Price Risk" sub="IFRS 7 §40 — extend sensitivity to commodity-linked instruments.">
            {toggle("marketRisk","commodityRiskIncluded")}
          </Row>
        </div>
      );

      case "liquidity": return (
        <div>
          <div style={{ background:`${C.tealLight}11`, border:`1px solid ${C.tealLight}33`, borderRadius:8, padding:"12px 16px", marginBottom:20 }}>
            <div style={{ color:C.tealLight, fontWeight:700, fontSize:12, marginBottom:4 }}>IFRS 7 §39 & B11 — Liquidity Risk Rules</div>
            <div style={{ color:C.textMuted, fontSize:12 }}>Control how maturity bands are defined, how demand deposits are treated, and key liquidity ratios. IFRS 7 gives entities judgement over time band selection.</div>
          </div>
          <Row label="Demand Deposit Treatment" sub="IFRS 7 B11C — on-demand liabilities must be allocated to the earliest period.">
            <select value={draft.liquidity.demandDepositTreatment} onChange={e=>update("liquidity","demandDepositTreatment",e.target.value)} style={{ background:"#FFFFFF", border:`1px solid ${C.border}`, color:C.text, borderRadius:6, padding:"7px 12px", fontSize:13, width:"100%", fontFamily:"inherit" }}>
              <option value="earliest">Earliest Possible Date</option>
              <option value="behavioural">Behavioural Maturity</option>
              <option value="contractual">Contractual Maturity</option>
            </select>
          </Row>
          <Row label="Derivative Cash Flow Basis" sub="IFRS 7 B11D — whether to show derivative cash flows on gross or net settlement basis.">
            <select value={draft.liquidity.grossOrNet} onChange={e=>update("liquidity","grossOrNet",e.target.value)} style={{ background:"#FFFFFF", border:`1px solid ${C.border}`, color:C.text, borderRadius:6, padding:"7px 12px", fontSize:13, width:"100%", fontFamily:"inherit" }}>
              <option value="gross">Gross Settlement</option>
              <option value="net">Net Settlement</option>
            </select>
          </Row>
          <Row label="LCR Internal Target (%)" sub="Liquidity Coverage Ratio minimum — regulatory minimum is 100%.">
            {inp("liquidity","lcrTarget","number",100,200)}
          </Row>
          <Row label="NSFR Internal Target (%)" sub="Net Stable Funding Ratio minimum — regulatory minimum is 100%.">
            {inp("liquidity","nsfrTarget","number",100,200)}
          </Row>
          <div style={{ marginTop:16, padding:"14px 16px", background:`#F0F1F8`, borderRadius:8, border:`1px solid ${C.border}` }}>
            <div style={{ color:C.tealLight, fontSize:12, fontWeight:700, marginBottom:10 }}>Current Maturity Bands</div>
            <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
              {draft.liquidity.maturityBands.map((b,i)=>(
                <span key={i} style={{ background:`${C.tealLight}22`, color:C.tealLight, border:`1px solid ${C.tealLight}44`, borderRadius:20, padding:"4px 12px", fontSize:12 }}>{b}</span>
              ))}
            </div>
            <div style={{ color:C.textMuted, fontSize:11, marginTop:8 }}>IFRS 7 B11 — bands are entity-defined. These match the suggested guidance bands.</div>
          </div>
        </div>
      );

      case "hedge": return (
        <div>
          <div style={{ background:`${C.green}11`, border:`1px solid ${C.green}33`, borderRadius:8, padding:"12px 16px", marginBottom:20 }}>
            <div style={{ color:C.green, fontWeight:700, fontSize:12, marginBottom:4 }}>IFRS 7 §21A–24G | IFRS 9 §6.4 — Hedge Accounting Rules</div>
            <div style={{ color:C.textMuted, fontSize:12 }}>Define effectiveness thresholds and hedge configuration rules. Instruments outside the effectiveness range will be flagged as ineffective in dashboards.</div>
          </div>
          <Row label="Minimum Effectiveness Threshold (%)" sub="IFRS 9 §6.4.1 — hedge must be within the effectiveness range. Default lower bound: 80%.">
            {inp("hedge","effectivenessMin","number",50,99)}
          </Row>
          <Row label="Maximum Effectiveness Threshold (%)" sub="IFRS 9 §6.4.1 — upper bound of acceptable hedge effectiveness. Default: 125%.">
            {inp("hedge","effectivenessMax","number",101,200)}
          </Row>
          <Row label="Hedge Ratio Tolerance (%)" sub="IFRS 9 §6.5.7 — acceptable deviation in hedge ratio before rebalancing is required.">
            {inp("hedge","hedgeRatioTolerance","number",1,20)}
          </Row>
          <Row label="Allow Risk Component Hedging" sub="IFRS 7 §22C — permit designation of a risk component (e.g. LIBOR component) as hedged item.">
            {toggle("hedge","riskComponentsAllowed")}
          </Row>
          <Row label="Allow Dynamic Hedging" sub="IFRS 7 §23C — if enabled, exempts frequently reset hedges from certain quantitative disclosures.">
            {toggle("hedge","dynamicHedgingAllowed")}
          </Row>
          <Row label="Allow Hedge Rebalancing" sub="IFRS 9 §6.5.7 — allows adjustment of hedge ratio without discontinuing the hedging relationship.">
            {toggle("hedge","rebalancingAllowed")}
          </Row>
          <div style={{ marginTop:16, padding:"14px 16px", background:`${C.gold}11`, borderRadius:8, border:`1px solid ${C.gold}33` }}>
            <div style={{ color:C.gold, fontSize:12, fontWeight:700, marginBottom:8 }}>📊 Effectiveness Range Preview</div>
            <div style={{ position:"relative", height:28, background:"#FFFFFF", borderRadius:8, overflow:"hidden" }}>
              <div style={{ position:"absolute", left:`${draft.hedge.effectivenessMin/2}%`, width:`${(draft.hedge.effectivenessMax-draft.hedge.effectivenessMin)/2}%`, height:"100%", background:`${C.green}44`, borderRadius:4 }}/>
              <div style={{ position:"absolute", left:`${98/2}%`, width:2, height:"100%", background:C.gold }}/>
              <div style={{ position:"absolute", left:0, top:0, width:"100%", height:"100%", display:"flex", alignItems:"center", justifyContent:"center", color:C.text, fontSize:11 }}>
                Effective Zone: {draft.hedge.effectivenessMin}% — {draft.hedge.effectivenessMax}%
              </div>
            </div>
          </div>
        </div>
      );

      case "concentration": return (
        <div>
          <div style={{ background:`${C.amber}11`, border:`1px solid ${C.amber}33`, borderRadius:8, padding:"12px 16px", marginBottom:20 }}>
            <div style={{ color:C.amber, fontWeight:700, fontSize:12, marginBottom:4 }}>IFRS 7 §34(c) & B8 — Concentration Risk Rules</div>
            <div style={{ color:C.textMuted, fontSize:12 }}>Set internal concentration limits by counterparty, sector, and geography. Breaches will be flagged with warnings in the credit risk dashboard.</div>
          </div>
          <Row label="Single Counterparty Limit (% of portfolio)" sub="IFRS 7 §34(c) — maximum exposure to any single counterparty.">
            {inp("concentration","singleCounterpartyLimit","number",1,50)}
          </Row>
          <Row label="Sector Concentration Limit (%)" sub="Maximum exposure to any single industry sector.">
            {inp("concentration","sectorLimit","number",5,60)}
          </Row>
          <Row label="Geography Concentration Limit (%)" sub="Maximum exposure to any single country or region.">
            {inp("concentration","geographyLimit","number",5,60)}
          </Row>
          <Row label="Rating Watch Threshold" sub="Instruments at or below this rating are placed on credit watch.">
            <select value={draft.concentration.ratingThresholdWatch} onChange={e=>update("concentration","ratingThresholdWatch",e.target.value)} style={{ background:"#FFFFFF", border:`1px solid ${C.border}`, color:C.text, borderRadius:6, padding:"7px 12px", fontSize:13, width:"100%", fontFamily:"inherit" }}>
              {["BB+","BB","BB-","B+","B","B-","CCC"].map(r=><option key={r} value={r}>{r}</option>)}
            </select>
          </Row>
          <div style={{ marginTop:20 }}>
            <div style={{ color:C.amber, fontSize:12, fontWeight:700, marginBottom:12 }}>📊 Current Sector Exposures vs Limit</div>
            {Object.entries(
              DEFAULT_INSTRUMENTS.reduce((m,f)=>{ m[f.sector]=(m[f.sector]||0)+Math.abs(f.carryingAmount); return m; },{})
            ).map(([sector,exp])=>{
              const total=DEFAULT_INSTRUMENTS.reduce((s,f)=>s+Math.abs(f.carryingAmount),0);
              const sectorPct=(exp/total)*100;
              const breach=sectorPct>draft.concentration.sectorLimit;
              return (
                <div key={sector} style={{ marginBottom:10 }}>
                  <div style={{ display:"flex", justifyContent:"space-between", marginBottom:4 }}>
                    <span style={{ color:breach?C.red:C.text, fontSize:12 }}>{sector}{breach?" ⚠️":""}</span>
                    <span style={{ color:breach?C.red:C.textMuted, fontSize:12, fontWeight:600 }}>{sectorPct.toFixed(1)}% {breach?`> ${draft.concentration.sectorLimit}% limit`:""}</span>
                  </div>
                  <div style={{ height:6, background:"#FFFFFF", borderRadius:3, overflow:"hidden" }}>
                    <div style={{ height:"100%", width:`${Math.min(sectorPct,100)}%`, background:breach?C.red:C.tealLight, borderRadius:3, transition:"width 0.3s" }}/>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );

      default: return null;
    }
  };

  return (
    <div>
      <SectionTitle sub="Configure IFRS 7 compliance thresholds, staging rules, and risk parameters. Changes apply instantly across all dashboards.">
        Rules & Thresholds Engine
      </SectionTitle>

      {/* Change tracker */}
      {changes.length > 0 && (
        <Card style={{ marginBottom:20, padding:"14px 20px", borderLeft:`3px solid ${C.amber}` }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
            <div>
              <div style={{ color:C.amber, fontWeight:700, fontSize:13 }}>⚠️ {changes.length} unsaved change{changes.length>1?"s":""}</div>
              <div style={{ color:C.textMuted, fontSize:11, marginTop:4 }}>{changes.slice(-3).map(c=>`${c.label}: ${c.from} → ${c.to}`).join(" | ")}</div>
            </div>
            <div style={{ display:"flex", gap:8 }}>
              <button onClick={handleReset} style={{ background:"transparent", border:`1px solid ${C.border}`, color:C.textMuted, borderRadius:6, padding:"7px 14px", fontSize:12, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>↺ Reset</button>
              <button onClick={handleSave} style={{ background:C.gold, border:"none", color:"#FFFFFF", borderRadius:6, padding:"7px 18px", fontSize:12, fontWeight:700, cursor:"pointer", fontFamily:"inherit" }}>✓ Save & Apply Rules</button>
            </div>
          </div>
        </Card>
      )}

      {saved && (
        <div style={{ marginBottom:20, padding:"12px 18px", background:`${C.green}18`, border:`1px solid ${C.green}44`, borderRadius:8, color:C.green, fontSize:13, fontWeight:600 }}>
          ✅ Rules saved and applied — all dashboards updated
        </div>
      )}

      <div style={{ display:"grid", gridTemplateColumns:"220px 1fr", gap:20 }}>
        {/* Section nav */}
        <div>
          <Card style={{ padding:8 }}>
            {SECTIONS.map(s=>(
              <button key={s.id} onClick={()=>setActiveSection(s.id)} style={{ display:"flex", alignItems:"center", gap:10, width:"100%", padding:"11px 14px", borderRadius:8, border:"none", cursor:"pointer", background:activeSection===s.id?`${s.color}22`:"transparent", color:activeSection===s.id?s.color:C.textMuted, borderLeft:activeSection===s.id?`2px solid ${s.color}`:"2px solid transparent", marginBottom:2, textAlign:"left", fontFamily:"inherit" }}>
                <span style={{ fontSize:16 }}>{s.icon}</span>
                <div>
                  <div style={{ fontSize:12, fontWeight:activeSection===s.id?700:400 }}>{s.label}</div>
                  <div style={{ fontSize:10, color:C.textMuted }}>{s.ref}</div>
                </div>
              </button>
            ))}
          </Card>

          {/* Summary card */}
          <Card style={{ marginTop:16, padding:16 }}>
            <div style={{ color:C.textMuted, fontSize:11, textTransform:"uppercase", letterSpacing:1, marginBottom:12 }}>Active Rules Summary</div>
            <div style={{ fontSize:12, lineHeight:2 }}>
              <div style={{ display:"flex", justifyContent:"space-between" }}><span style={{ color:C.textMuted }}>Stage 2 trigger</span><span style={{ color:C.amber, fontWeight:600 }}>{draft.ecl.stage2DaysPastDue}d</span></div>
              <div style={{ display:"flex", justifyContent:"space-between" }}><span style={{ color:C.textMuted }}>Stage 3 trigger</span><span style={{ color:C.red, fontWeight:600 }}>{draft.ecl.stage3DaysPastDue}d</span></div>
              <div style={{ display:"flex", justifyContent:"space-between" }}><span style={{ color:C.textMuted }}>IR shock</span><span style={{ color:C.gold, fontWeight:600 }}>±{draft.marketRisk.irScenarios[0]}bps</span></div>
              <div style={{ display:"flex", justifyContent:"space-between" }}><span style={{ color:C.textMuted }}>FX sensitivity</span><span style={{ color:C.gold, fontWeight:600 }}>±{draft.marketRisk.fxSensitivityPct}%</span></div>
              <div style={{ display:"flex", justifyContent:"space-between" }}><span style={{ color:C.textMuted }}>VaR confidence</span><span style={{ color:C.gold, fontWeight:600 }}>{draft.marketRisk.varConfidence}%</span></div>
              <div style={{ display:"flex", justifyContent:"space-between" }}><span style={{ color:C.textMuted }}>Hedge min eff.</span><span style={{ color:C.green, fontWeight:600 }}>{draft.hedge.effectivenessMin}%</span></div>
              <div style={{ display:"flex", justifyContent:"space-between" }}><span style={{ color:C.textMuted }}>Sector limit</span><span style={{ color:C.amber, fontWeight:600 }}>{draft.concentration.sectorLimit}%</span></div>
            </div>
          </Card>
        </div>

        {/* Main rule editor */}
        <Card>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20, paddingBottom:16, borderBottom:`1px solid ${C.border}` }}>
            <div>
              <h3 style={{ color:C.gold, fontSize:16, fontWeight:700, fontFamily:"'DM Sans',sans-serif" }}>
                {SECTIONS.find(s=>s.id===activeSection)?.icon} {SECTIONS.find(s=>s.id===activeSection)?.label}
              </h3>
              <div style={{ color:C.textMuted, fontSize:11, marginTop:2 }}>
                Reference: {SECTIONS.find(s=>s.id===activeSection)?.ref}
              </div>
            </div>
            <div style={{ display:"flex", gap:8 }}>
              <button onClick={handleReset} style={{ background:"transparent", border:`1px solid ${C.border}`, color:C.textMuted, borderRadius:6, padding:"7px 14px", fontSize:12, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>↺ Reset All</button>
              <button onClick={handleSave} style={{ background:C.gold, border:"none", color:"#FFFFFF", borderRadius:6, padding:"7px 18px", fontSize:12, fontWeight:700, cursor:"pointer", fontFamily:"inherit" }}>✓ Save & Apply</button>
            </div>
          </div>
          {renderSection()}
        </Card>
      </div>
    </div>
  );
};

// ─── DATA INPUT PAGE ───────────────────────────────────────────────────────────
const DataInputPage = ({ uploadedFiles, onUpload, onReset }) => {
  const [dragging, setDragging] = useState({});
  const [errors, setErrors]     = useState({});
  const [previews, setPreviews] = useState({});
  const [busy, setBusy]         = useState({});
  const refs = useRef({});

  const FILE_CONFIGS = [
    { key:"financial_instruments", label:"Financial Instruments", icon:"🏦", desc:"Loans, bonds, derivatives — core instrument data", required:true,  color:C.gold      },
    { key:"ecl_trend",             label:"ECL Trend History",     icon:"📉", desc:"Expected credit losses by stage across periods",   required:false, color:C.amber     },
    { key:"liquidity_maturity",    label:"Liquidity Maturity",    icon:"💧", desc:"Asset & liability cash flows by maturity band",    required:false, color:C.tealLight },
    { key:"market_risk",           label:"Market Risk",           icon:"📈", desc:"Interest rate & FX sensitivity scenarios",         required:false, color:C.purple    },
    { key:"hedge_data",            label:"Hedge Accounting",      icon:"🔗", desc:"Hedge instruments, effectiveness & P&L impact",    required:false, color:C.green     },
  ];

  const processFile = useCallback((key, file) => {
    if (!file) return;
    if (!["csv","txt"].includes(file.name.split(".").pop().toLowerCase())) {
      setErrors(e => ({...e,[key]:"Only CSV files are accepted."}));
      return;
    }
    setBusy(b => ({...b,[key]:true}));
    setErrors(e => ({...e,[key]:null}));
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const {headers, rows} = parseCSV(ev.target.result);
        const missing = TEMPLATES[key].headers.filter(h => !headers.includes(h));
        if (missing.length) { setErrors(e => ({...e,[key]:`Missing columns: ${missing.join(", ")}`})); setBusy(b => ({...b,[key]:false})); return; }
        setPreviews(p => ({...p,[key]:{rows:rows.slice(0,3),total:rows.length,headers}}));
        onUpload(key, rows);
      } catch { setErrors(e => ({...e,[key]:"Parse error. Check file format."})); }
      setBusy(b => ({...b,[key]:false}));
    };
    reader.readAsText(file);
  }, [onUpload]);

  const hasUploads = Object.keys(uploadedFiles).length > 0;
  return (
    <div>
      <SectionTitle sub="Upload CSV files. All dashboards update instantly. Download templates for correct column formats.">Data Input & File Upload</SectionTitle>
      <Card style={{ marginBottom:24, padding:"16px 22px", borderLeft:`3px solid ${hasUploads?C.green:C.amber}` }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:12 }}>
          <div style={{ display:"flex", alignItems:"center", gap:14 }}>
            <span style={{ fontSize:28 }}>{hasUploads?"✅":"⚠️"}</span>
            <div>
              <div style={{ color:C.text, fontWeight:600, fontSize:14 }}>{hasUploads?`${Object.keys(uploadedFiles).length} file(s) loaded — dashboards reflect your data`:"Using built-in dummy data"}</div>
              <div style={{ color:C.textMuted, fontSize:12, marginTop:4, display:"flex", gap:14, flexWrap:"wrap" }}>
                {FILE_CONFIGS.map(f=><span key={f.key} style={{ color:uploadedFiles[f.key]?C.green:C.textMuted }}>{uploadedFiles[f.key]?"✓":"○"} {f.label}</span>)}
              </div>
            </div>
          </div>
          {hasUploads&&<button onClick={onReset} style={{ background:"transparent", border:`1px solid ${C.red}`, color:C.red, borderRadius:6, padding:"7px 16px", fontSize:12, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>↺ Reset to Dummy Data</button>}
        </div>
      </Card>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:20, marginBottom:28 }}>
        {FILE_CONFIGS.map(({key,label,icon,desc,required,color})=>{
          const uploaded=!!uploadedFiles[key];const preview=previews[key];const error=errors[key];const loading=busy[key];const isDrag=dragging[key];
          return (
            <Card key={key} style={{ padding:0, border:`1px solid ${uploaded?color+"66":isDrag?color:C.border}`, transition:"border-color 0.2s" }}>
              <div style={{ padding:"16px 20px", borderBottom:`1px solid ${C.border}`, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                  <span style={{ fontSize:22 }}>{icon}</span>
                  <div><div style={{ color:C.text, fontWeight:600, fontSize:14 }}>{label}</div><div style={{ color:C.textMuted, fontSize:11 }}>{desc}</div></div>
                </div>
                <div style={{ display:"flex", gap:6 }}>{required&&<Badge color={C.gold}>Required</Badge>}{uploaded&&<Badge color={C.green}>✓ Loaded</Badge>}</div>
              </div>
              <div onDragOver={e=>{e.preventDefault();setDragging(d=>({...d,[key]:true}));}} onDragLeave={()=>setDragging(d=>({...d,[key]:false}))} onDrop={e=>{e.preventDefault();setDragging(d=>({...d,[key]:false}));processFile(key,e.dataTransfer.files[0]);}} onClick={()=>refs.current[key]?.click()}
                style={{ margin:16, borderRadius:10, border:`2px dashed ${isDrag?color:uploaded?color+"55":C.border}`, padding:"28px 20px", textAlign:"center", cursor:"pointer", background:isDrag?`${color}11`:uploaded?`${color}09`:`#F0F1F8`, transition:"all 0.2s" }}>
                <input ref={el=>refs.current[key]=el} type="file" accept=".csv,.txt" style={{ display:"none" }} onChange={e=>{processFile(key,e.target.files[0]);e.target.value="";}}/>
                {loading?<div style={{ color:C.textMuted,fontSize:13 }}>⏳ Processing…</div>:uploaded?<div><div style={{ fontSize:32,marginBottom:8 }}>✅</div><div style={{ color:C.green,fontWeight:600,fontSize:13 }}>{previews[key]?.total} rows loaded</div><div style={{ color:C.textMuted,fontSize:11,marginTop:4 }}>Click or drag to replace</div></div>:<div><div style={{ fontSize:32,marginBottom:8 }}>📂</div><div style={{ color:C.text,fontWeight:500,fontSize:13 }}>Drag & drop CSV here</div><div style={{ color:C.textMuted,fontSize:11,marginTop:4 }}>or click to browse</div></div>}
              </div>
              {error&&<div style={{ margin:"0 16px 12px", padding:"10px 14px", background:`${C.red}18`, border:`1px solid ${C.red}44`, borderRadius:8, color:C.red, fontSize:12 }}>⚠️ {error}</div>}
              {preview&&!error&&<div style={{ margin:"0 16px 12px", padding:"10px 14px", background:`${C.green}0F`, border:`1px solid ${C.green}33`, borderRadius:8 }}><div style={{ color:C.green, fontSize:11, fontWeight:700, marginBottom:6 }}>PREVIEW — {preview.total} rows</div><div style={{ overflowX:"auto" }}><table style={{ width:"100%", borderCollapse:"collapse", fontSize:10 }}><thead><tr>{preview.headers.slice(0,5).map(h=><th key={h} style={{ color:C.textMuted, padding:"3px 8px", textAlign:"left" }}>{h}</th>)}{preview.headers.length>5&&<th>…</th>}</tr></thead><tbody>{preview.rows.map((row,i)=><tr key={i}>{preview.headers.slice(0,5).map(h=><td key={h} style={{ color:C.text, padding:"3px 8px" }}>{String(row[h]).slice(0,16)}</td>)}{preview.headers.length>5&&<td>…</td>}</tr>)}</tbody></table></div></div>}
              <div style={{ padding:"12px 16px", borderTop:`1px solid ${C.border}`, display:"flex", gap:8 }}>
                <button onClick={e=>{e.stopPropagation();downloadTemplate(key);}} style={{ flex:1, background:"transparent", border:`1px solid ${C.border}`, color:C.textMuted, borderRadius:6, padding:"7px 0", fontSize:11, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>↓ Download Template</button>
                {uploaded&&<button onClick={e=>{e.stopPropagation();onUpload(key,null);setPreviews(p=>{const n={...p};delete n[key];return n;});}} style={{ background:"transparent", border:`1px solid ${C.red}55`, color:C.red, borderRadius:6, padding:"7px 14px", fontSize:11, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>✕</button>}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

// ─── DASHBOARD PAGES ───────────────────────────────────────────────────────────

const CreditRiskPage=({instruments,eclData,rules})=>{
  const stages=["Stage 1","Stage 2","Stage 3"];
  const stageData=stages.map(stage=>{const items=instruments.filter(f=>f.computedStage===stage);return{stage,count:items.length,exposure:items.reduce((s,f)=>s+f.carryingAmount,0),ecl:items.reduce((s,f)=>s+f.ecl,0)};});
  return (
    <div>
      <SectionTitle sub={`Rules: Stage 2 ≥${rules.ecl.stage2DaysPastDue}d | Stage 3 ≥${rules.ecl.stage3DaysPastDue}d | Low credit risk: ${rules.ecl.lowCreditRiskRating}+`}>Credit Risk Dashboard</SectionTitle>
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:16,marginBottom:24}}>
        {stageData.map(s=><Card key={s.stage} style={{borderLeft:`3px solid ${STAGE_COLORS[s.stage]}`}}><div style={{color:STAGE_COLORS[s.stage],fontSize:13,fontWeight:700,marginBottom:8}}>{s.stage}</div><div style={{color:C.text,fontSize:22,fontWeight:700}}>{fmt(s.exposure)}</div><div style={{color:C.textMuted,fontSize:11,marginTop:4}}>Carrying Amount</div><div style={{marginTop:12,paddingTop:12,borderTop:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between"}}><div><div style={{color:C.textMuted,fontSize:10}}>ECL</div><div style={{color:STAGE_COLORS[s.stage],fontWeight:700}}>{fmt(s.ecl)}</div></div><div><div style={{color:C.textMuted,fontSize:10}}>Coverage</div><div style={{color:C.text,fontWeight:700}}>{s.exposure>0?pct((s.ecl/s.exposure)*100):"—"}</div></div><div><div style={{color:C.textMuted,fontSize:10}}>Count</div><div style={{color:C.text,fontWeight:700}}>{s.count}</div></div></div></Card>)}
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:16}}>
        <Card><h3 style={{color:C.text,fontSize:13,marginBottom:16,textTransform:"uppercase",letterSpacing:1}}>ECL Reconciliation</h3><ResponsiveContainer width="100%" height={250}><BarChart data={eclData.slice(-4)}><CartesianGrid strokeDasharray="3 3" stroke={C.border}/><XAxis dataKey="period" tick={{fill:C.textMuted,fontSize:11}}/><YAxis tick={{fill:C.textMuted,fontSize:10}}/><Tooltip content={<Tip/>}/><Legend wrapperStyle={{color:C.textMuted,fontSize:12}}/><Bar dataKey="stage1" name="Stage 1" stackId="a" fill={C.green}/><Bar dataKey="stage2" name="Stage 2" stackId="a" fill={C.amber}/><Bar dataKey="stage3" name="Stage 3" stackId="a" fill={C.red} radius={[4,4,0,0]}/></BarChart></ResponsiveContainer></Card>
        <Card><h3 style={{color:C.text,fontSize:13,marginBottom:16,textTransform:"uppercase",letterSpacing:1}}>Exposure vs ECL by Stage</h3><ResponsiveContainer width="100%" height={250}><BarChart data={stageData}><CartesianGrid strokeDasharray="3 3" stroke={C.border}/><XAxis dataKey="stage" tick={{fill:C.textMuted,fontSize:11}}/><YAxis tick={{fill:C.textMuted,fontSize:10}} tickFormatter={fmt}/><Tooltip content={<Tip/>}/><Legend wrapperStyle={{color:C.textMuted,fontSize:12}}/><Bar dataKey="exposure" name="Exposure" fill={C.tealLight} radius={[4,4,0,0]}/><Bar dataKey="ecl" name="ECL" fill={C.amber} radius={[4,4,0,0]}/></BarChart></ResponsiveContainer></Card>
      </div>
      <Card>
        <h3 style={{color:C.text,fontSize:13,marginBottom:16,textTransform:"uppercase",letterSpacing:1}}>Instrument-Level Credit Detail — Staged by Rules</h3>
        <div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse"}}>
          <thead><tr style={{borderBottom:`1px solid ${C.border}`}}><TH>ID</TH><TH>Name</TH><TH>Rating</TH><TH right>Days Past Due</TH><TH right>Carrying Amt</TH><TH right>ECL</TH><TH right>Coverage</TH><TH>Original Stage</TH><TH>Computed Stage</TH></tr></thead>
          <tbody>{instruments.filter(f=>f.stage!=="N/A").map((f,i)=>{
            const changed=f.computedStage!==f.stage;
            return <tr key={f.id} style={{borderBottom:`1px solid ${C.border}22`,background:changed?`${C.amber}09`:i%2===0?`#F8F9FC`:"transparent"}}>
              <TD style={{color:C.textMuted,fontFamily:"monospace",fontSize:11}}>{f.id}</TD>
              <TD style={{color:C.text,fontWeight:500}}>{f.name}</TD>
              <TD><Badge color={["AAA","AA","A"].includes(f.rating)?C.green:["BBB"].includes(f.rating)?C.gold:["B+","BB"].includes(f.rating)?C.amber:C.red}>{f.rating}</Badge></TD>
              <TD style={{color:f.daysPastDue>=rules.ecl.stage3DaysPastDue?C.red:f.daysPastDue>=rules.ecl.stage2DaysPastDue?C.amber:C.green,textAlign:"right",fontWeight:600}}>{f.daysPastDue}d</TD>
              <TD style={{color:C.text,textAlign:"right"}}>{fmt(f.carryingAmount)}</TD>
              <TD style={{color:C.amber,textAlign:"right"}}>{fmt(f.ecl)}</TD>
              <TD style={{color:C.text,textAlign:"right"}}>{f.carryingAmount>0?pct((f.ecl/f.carryingAmount)*100):"—"}</TD>
              <TD><Badge color={STAGE_COLORS[f.stage]}>{f.stage}</Badge></TD>
              <TD><Badge color={STAGE_COLORS[f.computedStage]}>{f.computedStage}{changed?" ⚡":""}</Badge></TD>
            </tr>;
          })}</tbody>
        </table></div>
        <div style={{marginTop:12,color:C.textMuted,fontSize:11}}>⚡ = Stage differs from original due to current rules configuration</div>
      </Card>
    </div>
  );
};

const LiquidityRiskPage=({liquidityData,rules})=>{
  let cum=0;const data=liquidityData.map(d=>{cum+=d.assets-d.liabilities;return{...d,net:d.assets-d.liabilities,cumNet:cum};});
  return (
    <div>
      <SectionTitle sub={`Treatment: ${rules.liquidity.demandDepositTreatment} | Settlement: ${rules.liquidity.grossOrNet} | LCR target: ${rules.liquidity.lcrTarget}%`}>Liquidity Risk Dashboard</SectionTitle>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:16,marginBottom:24}}>
        <KpiCard label="Total Assets" value={fmt(liquidityData.reduce((s,d)=>s+d.assets,0)*1000)} sub="Contractual undiscounted" color={C.green} icon="📈"/>
        <KpiCard label="Total Liabilities" value={fmt(liquidityData.reduce((s,d)=>s+d.liabilities,0)*1000)} sub="Contractual undiscounted" color={C.red} icon="📉"/>
        <KpiCard label="Net Position" value={fmt(liquidityData.reduce((s,d)=>s+d.assets-d.liabilities,0)*1000)} sub="Net liquidity gap" color={C.tealLight} icon="⚖️"/>
        <KpiCard label="LCR vs Target" value={`142% / ${rules.liquidity.lcrTarget}%`} sub={142>=rules.liquidity.lcrTarget?"Above target ✓":"Below target ⚠️"} color={142>=rules.liquidity.lcrTarget?C.green:C.red} icon="🛡️"/>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1.2fr 1fr",gap:16,marginBottom:16}}>
        <Card><h3 style={{color:C.text,fontSize:13,marginBottom:16,textTransform:"uppercase",letterSpacing:1}}>Maturity Profile</h3><ResponsiveContainer width="100%" height={270}><BarChart data={liquidityData}><CartesianGrid strokeDasharray="3 3" stroke={C.border}/><XAxis dataKey="band" tick={{fill:C.textMuted,fontSize:11}}/><YAxis tick={{fill:C.textMuted,fontSize:10}}/><Tooltip content={<Tip/>}/><Legend wrapperStyle={{color:C.textMuted,fontSize:12}}/><Bar dataKey="assets" name="Assets" fill={C.tealLight} radius={[4,4,0,0]}/><Bar dataKey="liabilities" name="Liabilities" fill={C.red} radius={[4,4,0,0]}/></BarChart></ResponsiveContainer></Card>
        <Card><h3 style={{color:C.text,fontSize:13,marginBottom:16,textTransform:"uppercase",letterSpacing:1}}>Cumulative Net Gap</h3><ResponsiveContainer width="100%" height={270}><LineChart data={data}><CartesianGrid strokeDasharray="3 3" stroke={C.border}/><XAxis dataKey="band" tick={{fill:C.textMuted,fontSize:10}}/><YAxis tick={{fill:C.textMuted,fontSize:10}}/><Tooltip content={<Tip/>}/><Line type="monotone" dataKey="cumNet" name="Cumulative" stroke={C.gold} strokeWidth={3} dot={{fill:C.gold,r:5}}/><Line type="monotone" dataKey="net" name="Periodic" stroke={C.tealLight} strokeWidth={2} strokeDasharray="5 5"/></LineChart></ResponsiveContainer></Card>
      </div>
      <Card><h3 style={{color:C.text,fontSize:13,marginBottom:16,textTransform:"uppercase",letterSpacing:1}}>Maturity Band Table</h3>
        <table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr style={{borderBottom:`1px solid ${C.border}`}}><TH>Band</TH><TH right>Assets</TH><TH right>Liabilities</TH><TH right>Net Gap</TH><TH right>Cumulative</TH><TH right>Status</TH></tr></thead>
        <tbody>{data.map((d,i)=><tr key={i} style={{borderBottom:`1px solid ${C.border}22`,background:i%2===0?`#F8F9FC`:"transparent"}}>
          <TD style={{color:C.text,fontWeight:500}}>{d.band}</TD><TD style={{color:C.green,textAlign:"right"}}>{fmtNum(d.assets)}</TD><TD style={{color:C.red,textAlign:"right"}}>{fmtNum(d.liabilities)}</TD>
          <TD style={{color:d.net>=0?C.green:C.red,textAlign:"right",fontWeight:600}}>{d.net>=0?"+":""}{fmtNum(d.net)}</TD>
          <TD style={{color:d.cumNet>=0?C.gold:C.red,textAlign:"right",fontWeight:600}}>{d.cumNet>=0?"+":""}{fmtNum(d.cumNet)}</TD>
          <TD style={{textAlign:"right"}}><Badge color={d.net>=0?C.green:C.red}>{d.net>=0?"Surplus":"Deficit"}</Badge></TD>
        </tr>)}</tbody></table>
      </Card>
    </div>
  );
};

const MarketRiskPage=({marketData,rules})=>{
  const scenarios=[...rules.marketRisk.irScenarios].reverse().concat([0],...rules.marketRisk.irScenarios.map(v=>-v)).map(bps=>({scenario:bps===0?"Base":`${bps>0?"+":""}${bps}bps`,interestPnL:bps===0?0:Math.round(-bps*92.5),fxPnL:bps===0?0:Math.round(-bps*10.5)}));
  return (
    <div>
      <SectionTitle sub={`IR scenarios: ±${rules.marketRisk.irScenarios.join("/")}bps | FX: ±${rules.marketRisk.fxSensitivityPct}% | VaR: ${rules.marketRisk.varConfidence}% confidence`}>Market Risk Dashboard</SectionTitle>
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:16,marginBottom:24}}>
        <KpiCard label={`IR Sensitivity (+${rules.marketRisk.irScenarios[1]}bps)`} value={fmt(Math.abs(scenarios.find(s=>s.scenario===`+${rules.marketRisk.irScenarios[1]}bps`)?.interestPnL||0)*1000)} sub="P&L impact" color={C.red} icon="📊"/>
        <KpiCard label={`FX Sensitivity (±${rules.marketRisk.fxSensitivityPct}%)`} value={`±${rules.marketRisk.fxSensitivityPct}%`} sub="Applied to net open positions" color={C.amber} icon="💱"/>
        <KpiCard label={`VaR (${rules.marketRisk.varConfidence}%, ${rules.marketRisk.varHoldingPeriod}d)`} value={fmt(4800000)} sub="Value at Risk" color={C.gold} icon="🎯"/>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
        <Card><h3 style={{color:C.text,fontSize:13,marginBottom:16,textTransform:"uppercase",letterSpacing:1}}>Interest Rate Sensitivity — Driven by Rules</h3><ResponsiveContainer width="100%" height={280}><BarChart data={scenarios}><CartesianGrid strokeDasharray="3 3" stroke={C.border}/><XAxis dataKey="scenario" tick={{fill:C.textMuted,fontSize:11}}/><YAxis tick={{fill:C.textMuted,fontSize:10}}/><Tooltip content={<Tip/>}/><Bar dataKey="interestPnL" name="IR P&L Impact" radius={[4,4,0,0]}>{scenarios.map((d,i)=><Cell key={i} fill={d.interestPnL>=0?C.green:C.red}/>)}</Bar></BarChart></ResponsiveContainer></Card>
        <Card><h3 style={{color:C.text,fontSize:13,marginBottom:16,textTransform:"uppercase",letterSpacing:1}}>FX Sensitivity</h3><ResponsiveContainer width="100%" height={280}><BarChart data={scenarios}><CartesianGrid strokeDasharray="3 3" stroke={C.border}/><XAxis dataKey="scenario" tick={{fill:C.textMuted,fontSize:11}}/><YAxis tick={{fill:C.textMuted,fontSize:10}}/><Tooltip content={<Tip/>}/><Bar dataKey="fxPnL" name="FX P&L Impact" radius={[4,4,0,0]}>{scenarios.map((d,i)=><Cell key={i} fill={d.fxPnL>=0?C.tealLight:C.amber}/>)}</Bar></BarChart></ResponsiveContainer></Card>
      </div>
    </div>
  );
};

const HedgePage=({hedgeData,rules})=>{
  return (
    <div>
      <SectionTitle sub={`Effectiveness range: ${rules.hedge.effectivenessMin}%–${rules.hedge.effectivenessMax}% | Tolerance: ±${rules.hedge.hedgeRatioTolerance}%`}>Hedge Accounting Dashboard</SectionTitle>
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:16,marginBottom:24}}>
        <KpiCard label="Total Nominal" value={fmt(hedgeData.reduce((s,d)=>s+d.nominal,0)*1000)} sub="All hedging instruments" color={C.gold} icon="🔗"/>
        <KpiCard label="Avg Effectiveness" value={pct(hedgeData.reduce((s,d)=>s+d.effectiveness,0)/Math.max(hedgeData.length,1))} sub={`Range: ${rules.hedge.effectivenessMin}%–${rules.hedge.effectivenessMax}%`} color={C.green} icon="✅"/>
        <KpiCard label="Net Hedge P&L" value={fmt(hedgeData.reduce((s,d)=>s+d.pnlImpact,0)*1000)} sub="Current period" color={C.tealLight} icon="💼"/>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:16}}>
        <Card><h3 style={{color:C.text,fontSize:13,marginBottom:16,textTransform:"uppercase",letterSpacing:1}}>Hedge Effectiveness vs Rule Bounds</h3>
          <div style={{padding:"0 8px"}}>
            {hedgeData.map((h,i)=>{
              const effective=h.effectiveness>=rules.hedge.effectivenessMin&&h.effectiveness<=rules.hedge.effectivenessMax;
              return <div key={i} style={{marginBottom:18}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
                  <span style={{color:C.text,fontSize:13,fontWeight:500}}>{h.name}</span>
                  <span style={{color:effective?C.green:C.red,fontSize:13,fontWeight:700}}>{h.effectiveness}% {effective?"✓":"⚠️"}</span>
                </div>
                <div style={{position:"relative",height:10,background:"#FFFFFF",borderRadius:5}}>
                  <div style={{position:"absolute",left:`${rules.hedge.effectivenessMin/2}%`,width:`${(rules.hedge.effectivenessMax-rules.hedge.effectivenessMin)/2}%`,height:"100%",background:`${C.green}33`,borderRadius:5}}/>
                  <div style={{position:"absolute",left:`${Math.min(h.effectiveness/2,100)}%`,width:4,height:"100%",background:effective?C.green:C.red,borderRadius:5,transform:"translateX(-50%)"}}/>
                </div>
                <div style={{display:"flex",justifyContent:"space-between",marginTop:4}}>
                  <span style={{color:C.textMuted,fontSize:10}}>{rules.hedge.effectivenessMin}% min</span>
                  <span style={{color:C.textMuted,fontSize:10}}>{rules.hedge.effectivenessMax}% max</span>
                </div>
              </div>;
            })}
          </div>
        </Card>
        <Card><h3 style={{color:C.text,fontSize:13,marginBottom:16,textTransform:"uppercase",letterSpacing:1}}>Nominal Amounts</h3><ResponsiveContainer width="100%" height={260}><BarChart data={hedgeData}><CartesianGrid strokeDasharray="3 3" stroke={C.border}/><XAxis dataKey="name" tick={{fill:C.textMuted,fontSize:10}}/><YAxis tick={{fill:C.textMuted,fontSize:10}} tickFormatter={fmt}/><Tooltip content={<Tip/>}/><Bar dataKey="nominal" name="Nominal (K)" fill={C.tealLight} radius={[4,4,0,0]}/></BarChart></ResponsiveContainer></Card>
      </div>
      <Card><h3 style={{color:C.text,fontSize:13,marginBottom:16,textTransform:"uppercase",letterSpacing:1}}>Hedge Schedule</h3>
        <table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr style={{borderBottom:`1px solid ${C.border}`}}><TH>Hedge Type</TH><TH right>Nominal (K)</TH><TH right>Effectiveness</TH><TH right>P&L Impact (K)</TH><TH right>Status</TH></tr></thead>
        <tbody>{hedgeData.map((row,i)=>{const eff=row.effectiveness>=rules.hedge.effectivenessMin&&row.effectiveness<=rules.hedge.effectivenessMax;return<tr key={i} style={{borderBottom:`1px solid ${C.border}22`,background:i%2===0?`#F8F9FC`:"transparent"}}>
          <TD style={{color:C.text,fontWeight:500}}>{row.name}</TD><TD style={{color:C.text,textAlign:"right"}}>{fmtNum(row.nominal)}</TD>
          <TD style={{color:eff?C.green:C.red,textAlign:"right",fontWeight:700}}>{row.effectiveness}%</TD>
          <TD style={{color:row.pnlImpact>=0?C.green:C.red,textAlign:"right",fontWeight:600}}>{row.pnlImpact>=0?"+":""}{fmtNum(row.pnlImpact)}</TD>
          <TD style={{textAlign:"right"}}><Badge color={eff?C.green:C.red}>{eff?"Effective":"⚠️ Ineffective"}</Badge></TD>
        </tr>;})}</tbody></table>
      </Card>
    </div>
  );
};

const PortfolioPage=({instruments})=>{
  const [filter,setFilter]=useState("All");
  const types=["All",...Array.from(new Set(instruments.map(f=>f.type)))];
  const filtered=filter==="All"?instruments:instruments.filter(f=>f.type===filter);
  return (
    <div>
      <SectionTitle sub={`${instruments.length} instruments — stages computed from active rules`}>Full Instrument Portfolio</SectionTitle>
      <div style={{display:"flex",gap:8,marginBottom:20,flexWrap:"wrap"}}>{types.map(t=><Tab key={t} active={filter===t} onClick={()=>setFilter(t)}>{t}</Tab>)}</div>
      <Card><div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse"}}>
        <thead><tr style={{borderBottom:`2px solid ${C.border}`}}><TH>ID</TH><TH>Name</TH><TH>Type</TH><TH>Category</TH><TH>CCY</TH><TH right>Nominal</TH><TH right>Carrying</TH><TH right>Fair Value</TH><TH right>DPD</TH><TH>Computed Stage</TH><TH right>ECL</TH><TH>Rating</TH><TH>Sector</TH></tr></thead>
        <tbody>{filtered.map((f,i)=><tr key={f.id} style={{borderBottom:`1px solid ${C.border}22`,background:i%2===0?`#F8F9FC`:"transparent"}}>
          <TD style={{color:C.textMuted,fontFamily:"monospace",fontSize:10}}>{f.id}</TD>
          <TD style={{color:C.text,fontWeight:500,whiteSpace:"nowrap"}}>{f.name}</TD>
          <TD><Badge color={C.tealLight}>{f.type}</Badge></TD>
          <TD style={{color:C.textMuted,fontSize:11}}>{f.category}</TD>
          <TD style={{color:C.gold,fontWeight:600}}>{f.currency}</TD>
          <TD style={{color:C.text,textAlign:"right"}}>{fmt(f.nominalValue)}</TD>
          <TD style={{color:C.text,textAlign:"right",fontWeight:600}}>{fmt(f.carryingAmount)}</TD>
          <TD style={{color:C.tealLight,textAlign:"right"}}>{fmt(f.fairValue)}</TD>
          <TD style={{color:f.daysPastDue>0?C.amber:C.textMuted,textAlign:"right",fontWeight:f.daysPastDue>0?700:400}}>{f.daysPastDue}d</TD>
          <TD><Badge color={STAGE_COLORS[f.computedStage||f.stage]}>{f.computedStage||f.stage}</Badge></TD>
          <TD style={{color:f.ecl>0?C.amber:C.textMuted,textAlign:"right"}}>{fmt(f.ecl)}</TD>
          <TD><Badge color={["AAA","AA"].includes(f.rating)?C.green:["A","BBB"].includes(f.rating)?C.gold:f.rating==="N/A"?C.textMuted:C.red}>{f.rating}</Badge></TD>
          <TD style={{color:C.textMuted}}>{f.sector}</TD>
        </tr>)}</tbody>
        <tfoot><tr style={{borderTop:`2px solid ${C.border}`,background:`${C.gold}11`}}>
          <TD colSpan={5} style={{color:C.gold,fontWeight:700}}>TOTALS ({filtered.length})</TD>
          <TD style={{color:C.gold,textAlign:"right",fontWeight:700}}>{fmt(filtered.reduce((s,f)=>s+f.nominalValue,0))}</TD>
          <TD style={{color:C.gold,textAlign:"right",fontWeight:700}}>{fmt(filtered.reduce((s,f)=>s+f.carryingAmount,0))}</TD>
          <TD style={{color:C.gold,textAlign:"right",fontWeight:700}}>{fmt(filtered.reduce((s,f)=>s+f.fairValue,0))}</TD>
          <TD/><TD/><TD style={{color:C.amber,textAlign:"right",fontWeight:700}}>ECL: {fmt(filtered.reduce((s,f)=>s+f.ecl,0))}</TD><TD colSpan={2}/>
        </tr></tfoot>
      </table></div></Card>
    </div>
  );
};

// ─── ROOT APP ──────────────────────────────────────────────────────────────────
const PAGES=[
  {id:"upload",    label:"Data Input",       icon:"📂"},
  {id:"rules",     label:"Rules Engine",     icon:"⚙️"},
  {id:"credit",    label:"Credit Risk",       icon:"🔴"},
  {id:"liquidity", label:"Liquidity Risk",    icon:"💧"},
  {id:"market",    label:"Market Risk",       icon:"📈"},
  {id:"hedge",     label:"Hedge Accounting",  icon:"🔗"},
  {id:"portfolio", label:"Portfolio",         icon:"📋"},
];

export default function App() {
  const [page,setPage]             = useState("rules");
  const [sidebarOpen,setSidebar]   = useState(true);
  const [uploadedFiles,setUploads] = useState({});
  const [rules,setRules]           = useState(JSON.parse(JSON.stringify(DEFAULT_RULES)));
  const [toast,setToast]           = useState(null);

  const rawInstruments  = uploadedFiles.financial_instruments ? castInstruments(uploadedFiles.financial_instruments) : DEFAULT_INSTRUMENTS;
  const instruments     = applyRules(rawInstruments, rules);
  const eclData         = uploadedFiles.ecl_trend          ? castECL(uploadedFiles.ecl_trend)             : DEFAULT_ECL;
  const liquidityData   = uploadedFiles.liquidity_maturity ? castLiquidity(uploadedFiles.liquidity_maturity): DEFAULT_LIQUIDITY;
  const marketData      = uploadedFiles.market_risk        ? castMarket(uploadedFiles.market_risk)         : DEFAULT_MARKET;
  const hedgeData       = uploadedFiles.hedge_data         ? castHedge(uploadedFiles.hedge_data)           : DEFAULT_HEDGE;

  const handleUpload=(key,rows)=>{
    if(rows===null){setUploads(f=>{const n={...f};delete n[key];return n;});setToast({msg:`${TEMPLATES[key]?.label} removed`,color:C.amber});}
    else{setUploads(f=>({...f,[key]:rows}));setToast({msg:`✅ ${TEMPLATES[key]?.label} loaded — ${rows.length} rows`,color:C.green});}
  };
  const handleReset=()=>{setUploads({});setToast({msg:"Reset to dummy data",color:C.amber});};
  const handleRulesSave=(r)=>{setRules(r);setToast({msg:"✅ Rules applied — all dashboards updated",color:C.green});};

  useEffect(()=>{if(!toast)return;const t=setTimeout(()=>setToast(null),3500);return()=>clearTimeout(t);},[toast]);
  const uploadsCount=Object.keys(uploadedFiles).length;

  const renderPage=()=>{
    switch(page){
      case "upload":    return <DataInputPage uploadedFiles={uploadedFiles} onUpload={handleUpload} onReset={handleReset}/>;
      case "rules":     return <RulesPage rules={rules} setRules={setRules} onSave={handleRulesSave}/>;
      case "credit":    return <CreditRiskPage instruments={instruments} eclData={eclData} rules={rules}/>;
      case "liquidity": return <LiquidityRiskPage liquidityData={liquidityData} rules={rules}/>;
      case "market":    return <MarketRiskPage marketData={marketData} rules={rules}/>;
      case "hedge":     return <HedgePage hedgeData={hedgeData} rules={rules}/>;
      case "portfolio": return <PortfolioPage instruments={instruments}/>;
      default:          return null;
    }
  };

  return (
    <div style={{display:"flex",minHeight:"100vh",background:C.navy,fontFamily:"'DM Sans',sans-serif",color:C.text}}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=DM+Sans:wght@300;400;500;600;700&display=swap');*{box-sizing:border-box;margin:0;padding:0}::-webkit-scrollbar{width:6px;height:6px}::-webkit-scrollbar-track{background:#F5F6FA}::-webkit-scrollbar-thumb{background:${C.border};border-radius:3px}button{font-family:'DM Sans',sans-serif}select,input{outline:none}`}</style>

      {toast&&<div style={{position:"fixed",top:20,right:24,zIndex:9999,background:"#FFFFFF",border:`1px solid ${toast.color}55`,borderLeft:`3px solid ${toast.color}`,borderRadius:8,padding:"12px 20px",color:C.text,fontSize:13,fontWeight:500,boxShadow:"0 8px 32px rgba(0,0,0,0.1)",maxWidth:380}}>{toast.msg}</div>}

      {/* SIDEBAR */}
      <div style={{width:sidebarOpen?250:62,background:C.sidebar,borderRight:"none",display:"flex",flexDirection:"column",transition:"width 0.3s ease",overflow:"hidden",flexShrink:0}}>
        <div style={{padding:"22px 16px 18px",borderBottom:`1px solid ${C.sidebar}`}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{width:36,height:36,background:C.sidebarActive,borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,flexShrink:0,color:"#FFFFFF"}}>⚖</div>
            {sidebarOpen&&<div><div style={{color:"#FFFFFF",fontSize:14,fontWeight:700}}>IFRS 7 Suite</div><div style={{color:C.sidebarText,fontSize:10}}>GlobalNex Bank Plc</div></div>}
          </div>
        </div>
        {sidebarOpen&&<div style={{padding:"10px 16px",borderBottom:`1px solid #2A2A3D`,display:"flex",gap:8,flexWrap:"wrap"}}>
          <span style={{background:`${uploadsCount>0?C.green:C.amber}22`,color:uploadsCount>0?C.green:C.amber,border:`1px solid ${uploadsCount>0?C.green:C.amber}44`,borderRadius:20,padding:"2px 8px",fontSize:10,fontWeight:600}}>{uploadsCount>0?`${uploadsCount} file(s)`:"Dummy data"}</span>
          <span style={{background:`${C.sidebarActive}22`,color:C.sidebarActive,border:`1px solid ${C.sidebarActive}44`,borderRadius:20,padding:"2px 8px",fontSize:10,fontWeight:600}}>Rules active</span>
        </div>}
        <nav style={{flex:1,padding:"10px 8px"}}>
          {PAGES.map(p=>(
            <button key={p.id} onClick={()=>setPage(p.id)} style={{display:"flex",alignItems:"center",gap:10,width:"100%",padding:"10px 12px",borderRadius:8,border:"none",cursor:"pointer",background:page===p.id?"#2A2A3D":"transparent",color:page===p.id?C.sidebarActive:C.sidebarText,borderLeft:page===p.id?`3px solid ${C.sidebarActive}`:"3px solid transparent",marginBottom:2,transition:"all 0.15s",textAlign:"left"}}>
              <span style={{fontSize:16,flexShrink:0}}>{p.icon}</span>
              {sidebarOpen&&<span style={{fontSize:13,fontWeight:page===p.id?600:400}}>{p.label}</span>}
              {sidebarOpen&&p.id==="rules"&&<span style={{marginLeft:"auto",background:C.sidebarActive,color:"#fff",borderRadius:10,fontSize:9,padding:"1px 6px",fontWeight:700}}>LIVE</span>}
            </button>
          ))}
        </nav>
        <button onClick={()=>setSidebar(!sidebarOpen)} style={{margin:"0 8px 14px",padding:"8px 12px",borderRadius:8,border:`1px solid #2A2A3D`,background:"transparent",color:C.sidebarText,cursor:"pointer",fontSize:12,fontFamily:"inherit"}}>{sidebarOpen?"← Collapse":"→"}</button>
      </div>

      {/* MAIN */}
      <div style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden"}}>
        <div style={{padding:"14px 28px",borderBottom:`1px solid ${C.border}`,background:"#FFFFFF",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div>
            <h1 style={{color:C.text,fontSize:15,fontWeight:600}}>{PAGES.find(p=>p.id===page)?.label}</h1>
            <p style={{color:C.textMuted,fontSize:10,marginTop:2}}>IFRS 7 Compliance Platform — Stage 2: ≥{rules.ecl.stage2DaysPastDue}d | Stage 3: ≥{rules.ecl.stage3DaysPastDue}d | IR: ±{rules.marketRisk.irScenarios[0]}bps | Hedge: {rules.hedge.effectivenessMin}–{rules.hedge.effectivenessMax}%</p>
          </div>
          <div style={{display:"flex",gap:10,alignItems:"center"}}>
            <span style={{background:`${C.green}22`,color:C.green,border:`1px solid ${C.green}44`,borderRadius:20,padding:"2px 10px",fontSize:11,fontWeight:600}}>Compliant</span>
            <button onClick={()=>setPage("rules")} style={{background:`${C.gold}18`,color:C.gold,border:`1px solid ${C.gold}44`,borderRadius:6,padding:"7px 14px",fontSize:12,fontWeight:600,cursor:"pointer"}}>⚙️ Rules Engine</button>
            <button onClick={()=>setPage("upload")} style={{background:uploadsCount>0?`${C.green}22`:`${C.amber}22`,color:uploadsCount>0?C.green:C.amber,border:`1px solid ${uploadsCount>0?C.green:C.amber}55`,borderRadius:6,padding:"7px 14px",fontSize:12,fontWeight:600,cursor:"pointer"}}>{uploadsCount>0?`📂 ${uploadsCount} Active`:"📂 Upload"}</button>
          </div>
        </div>
        <div style={{flex:1,overflow:"auto",padding:"26px 30px"}}>{renderPage()}</div>
        <div style={{padding:"8px 28px",borderTop:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between"}}>
          <span style={{color:C.textMuted,fontSize:10}}>© 2024 GlobalNex Bank Plc | IFRS 7 Compliance Suite | Illustrative data only</span>
          <span style={{color:C.textMuted,fontSize:10}}>Prepared in accordance with IFRS 7 Financial Instruments: Disclosures</span>
        </div>
      </div>
    </div>
  );
}

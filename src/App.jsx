import { useState, useRef, useEffect } from "react";

const ROLES = { STUDENT: "student", TEACHER: "teacher" };

// --- API Helper ---
async function callClaude(systemPrompt, userContent) {
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 1500,
        system: systemPrompt,
        messages: [{ role: "user", content: userContent }],
      }),
    });
    const data = await res.json();
    return data.content?.map((b) => b.text || "").join("\n") || "";
  } catch (e) {
    console.error(e);
    return null;
  }
}

// --- Storage ---
const storage = {
  async get(key) {
    try { const r = await window.storage.get(key); return r ? JSON.parse(r.value) : null; }
    catch { return null; }
  },
  async set(key, val) {
    try { await window.storage.set(key, JSON.stringify(val)); }
    catch (e) { console.error(e); }
  },
};

// --- Icons ---
const I = {
  Camera: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>,
  Send: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>,
  Book: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>,
  Check: () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>,
  Plus: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  Sparkle: () => <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0L14.59 8.41L23 12L14.59 15.59L12 24L9.41 15.59L1 12L9.41 8.41Z"/></svg>,
  Back: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>,
  ChevRight: () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>,
  Brain: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a5 5 0 0 1 5 5c0 .91-.26 1.76-.7 2.5"/><path d="M17 7a5 5 0 0 1-1 9.9"/><path d="M7 7a5 5 0 0 0 1 9.9"/><path d="M12 2a5 5 0 0 0-5 5c0 .91.26 1.76.7 2.5"/><path d="M12 18v4"/><path d="M8 22h8"/></svg>,
  Wand: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 4V2"/><path d="M15 16v-2"/><path d="M8 9h2"/><path d="M20 9h2"/><path d="M17.8 11.8L19 13"/><path d="M15 9h0"/><path d="M17.8 6.2L19 5"/><path d="m3 21 9-9"/><path d="M12.2 6.2L11 5"/></svg>,
};

// ==================== MAIN APP ====================
export default function MathQA() {
  const [role, setRole] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [view, setView] = useState("list");
  const [selectedQ, setSelectedQ] = useState(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    storage.get("mathqa-questions").then((q) => { if (q) setQuestions(q); setLoaded(true); });
  }, []);
  useEffect(() => { if (loaded) storage.set("mathqa-questions", questions); }, [questions, loaded]);

  const addQuestion = (q) => { setQuestions((p) => [q, ...p]); setView("list"); };
  const addAnswer = (qId, answer) => {
    setQuestions((prev) => prev.map((q) => (q.id === qId ? { ...q, answer, answered: true } : q)));
  };

  if (!role) return <RoleSelect onSelect={setRole} />;

  return (
    <div style={S.app}>
      <Header role={role} onSwitch={() => { setRole(null); setView("list"); }} />
      {view === "list" && (
        <QuestionList questions={questions} role={role}
          onSelect={(q) => { setSelectedQ(q); setView("detail"); }}
          onCreate={() => setView("create")}
          onRecommend={() => setView("recommend")} />
      )}
      {view === "create" && <CreateQuestion onSubmit={addQuestion} onBack={() => setView("list")} />}
      {view === "detail" && selectedQ && (
        <QuestionDetail question={questions.find((q) => q.id === selectedQ.id) || selectedQ}
          role={role} onBack={() => setView("list")} onAnswer={addAnswer} />
      )}
      {view === "recommend" && <RecommendProblems onBack={() => setView("list")} />}
    </div>
  );
}

// ==================== ROLE SELECT ====================
function RoleSelect({ onSelect }) {
  return (
    <div style={S.roleContainer}>
      <div style={S.roleInner}>
        <div style={S.logoMark}>π</div>
        <h1 style={S.roleTitle}>수학 질의응답</h1>
        <p style={S.roleSubtitle}>Math Q&A Platform</p>
        <div style={S.roleCards}>
          {[
            { r: ROLES.STUDENT, icon: "📐", label: "학생", desc: "문제 사진을 올리고 질문하기", color: "37,99,235" },
            { r: ROLES.TEACHER, icon: "🧑‍🏫", label: "선생님", desc: "풀이 제공 & 문제 추천", color: "16,185,129" },
          ].map((item) => (
            <button key={item.r} style={S.roleCard} onClick={() => onSelect(item.r)}
              onMouseEnter={(e) => { e.currentTarget.style.transform = "translateY(-6px)"; e.currentTarget.style.boxShadow = `0 20px 60px rgba(${item.color},0.2)`; }}
              onMouseLeave={(e) => { e.currentTarget.style.transform = ""; e.currentTarget.style.boxShadow = ""; }}>
              <div style={S.roleIcon}>{item.icon}</div>
              <div style={S.roleLabel}>{item.label}</div>
              <div style={S.roleDesc}>{item.desc}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ==================== HEADER ====================
function Header({ role, onSwitch }) {
  const s = role === ROLES.STUDENT;
  return (
    <div style={{ ...S.header, borderBottom: `2px solid ${s ? "#2563eb" : "#10b981"}` }}>
      <div style={S.headerLeft}><span style={S.headerLogo}>π</span><span style={S.headerTitleText}>수학 질의응답</span></div>
      <div style={S.headerRight}>
        <span style={{ ...S.roleBadge, background: s ? "#dbeafe" : "#d1fae5", color: s ? "#1d4ed8" : "#065f46" }}>
          {s ? "📐 학생" : "🧑‍🏫 선생님"}
        </span>
        <button style={S.switchBtn} onClick={onSwitch}>역할 변경</button>
      </div>
    </div>
  );
}

// ==================== QUESTION LIST ====================
function QuestionList({ questions, role, onSelect, onCreate, onRecommend }) {
  const s = role === ROLES.STUDENT;
  return (
    <div style={S.content}>
      <div style={S.listHeader}>
        <h2 style={S.listTitle}>{s ? "내 질문 목록" : "학생 질문 목록"}<span style={S.countBadge}>{questions.length}</span></h2>
        <div style={{ display: "flex", gap: 8 }}>
          {s ? (
            <button style={{ ...S.primaryBtn, background: "#2563eb" }} onClick={onCreate}><I.Plus /> 질문 올리기</button>
          ) : (
            <button style={{ ...S.primaryBtn, background: "#10b981" }} onClick={onRecommend}><I.Book /> 문제 추천</button>
          )}
        </div>
      </div>
      {questions.length === 0 ? (
        <div style={S.empty}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>📭</div>
          <p style={{ color: "#94a3b8", fontSize: 15 }}>아직 등록된 질문이 없습니다</p>
        </div>
      ) : (
        <div style={S.questionGrid}>
          {questions.map((q) => (
            <button key={q.id} style={S.qCard} onClick={() => onSelect(q)}
              onMouseEnter={(e) => { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = "0 8px 30px rgba(0,0,0,0.08)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.transform = ""; e.currentTarget.style.boxShadow = ""; }}>
              {q.image && <img src={q.image} alt="" style={S.qThumb} />}
              <div style={S.qCardBody}>
                <div style={S.qSubject}>{q.subject || "수학"}</div>
                <div style={S.qTitleText}>{q.title}</div>
                <div style={S.qExcerpt}>{q.body?.slice(0, 60)}...</div>
                <div style={S.qMeta}>
                  <span style={{ ...S.statusTag, background: q.answered ? "#d1fae5" : "#fef3c7", color: q.answered ? "#065f46" : "#92400e" }}>
                    {q.answered ? "✓ 답변 완료" : "⏳ 대기 중"}
                  </span>
                  <span style={S.qDate}>{q.date}</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ==================== CREATE QUESTION — DIAGNOSTIC WIZARD ====================
const WIZARD_STEPS = ["upload", "analyzing", "diagnose", "generating", "review"];
const STEP_LABELS = ["사진 업로드", "문제 분석", "어려운 점 진단", "질문 생성", "질문 확인"];

function CreateQuestion({ onSubmit, onBack }) {
  const [step, setStep] = useState("upload");
  const [image, setImage] = useState(null);
  const [imageData, setImageData] = useState(null);
  const [diagQuestions, setDiagQuestions] = useState([]);
  const [diagAnswers, setDiagAnswers] = useState({});
  const [currentDiag, setCurrentDiag] = useState(0);
  const [analysisInfo, setAnalysisInfo] = useState(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [subject, setSubject] = useState("수학");
  const [tags, setTags] = useState([]);
  const fileRef = useRef();

  const handleImage = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setImage(ev.target.result);
      setImageData({ base64: ev.target.result.split(",")[1], mediaType: file.type || "image/jpeg" });
    };
    reader.readAsDataURL(file);
  };

  // STEP 1 -> 2: Analyze image & generate diagnostic questions
  const startAnalysis = async () => {
    if (!imageData) return;
    setStep("analyzing");

    const sys = `당신은 수학 교육 전문 진단 AI입니다. 학생이 올린 수학 문제 사진을 보고:
1. 문제를 분석하여 어떤 단원/주제인지 파악
2. 학생이 이 문제에서 어려워할 수 있는 포인트를 파악
3. 학생이 정확히 어떤 부분을 모르는지 진단할 수 있는 선택형 질문 3~4개를 만들어주세요.

각 진단 질문은:
- 학생이 자신의 어려움을 구체적으로 표현할 수 있게 도와주는 질문
- 2~4개의 선택지 (복수 선택 가능 여부 포함)
- 선택지는 구체적이고 이해하기 쉬운 한국어

JSON으로만 반환:
{
  "topic": "관련 단원명",
  "subject": "과목 (수학/수학1/수학2/미적분/확률과통계/기하 중 하나)",
  "problemSummary": "문제 한 줄 요약",
  "diagnosticQuestions": [
    {
      "id": "q1",
      "question": "이 문제에서 어떤 부분이 가장 어려운가요?",
      "options": ["선택지1", "선택지2", "선택지3", "선택지4"],
      "multi": true
    }
  ]
}
JSON만 반환하세요.`;

    const content = [
      { type: "image", source: { type: "base64", media_type: imageData.mediaType, data: imageData.base64 } },
      { type: "text", text: "이 수학 문제를 분석하고 학생의 어려운 점을 진단할 수 있는 선택형 질문을 만들어주세요." },
    ];

    const result = await callClaude(sys, content);
    if (result) {
      try {
        const clean = result.replace(/```json|```/g, "").trim();
        const parsed = JSON.parse(clean);
        setAnalysisInfo({ topic: parsed.topic, problemSummary: parsed.problemSummary });
        setSubject(parsed.subject || "수학");
        setDiagQuestions(parsed.diagnosticQuestions || []);
        setCurrentDiag(0);
        setDiagAnswers({});
        setStep("diagnose");
      } catch {
        setDiagQuestions([{
          id: "q1", question: "이 문제에서 어떤 부분이 어려운가요?",
          options: ["문제 이해 자체가 어려움", "어떤 공식을 써야 할지 모르겠음", "풀이 과정 중간에 막힘", "답은 구했지만 맞는지 확인하고 싶음"],
          multi: true,
        }]);
        setStep("diagnose");
      }
    }
  };

  const toggleAnswer = (qId, option) => {
    setDiagAnswers((prev) => {
      const current = prev[qId] || [];
      const has = current.includes(option);
      return { ...prev, [qId]: has ? current.filter((x) => x !== option) : [...current, option] };
    });
  };

  const selectSingle = (qId, option) => {
    setDiagAnswers((prev) => ({ ...prev, [qId]: [option] }));
  };

  const nextDiag = () => {
    if (currentDiag < diagQuestions.length - 1) {
      setCurrentDiag((p) => p + 1);
    } else {
      generateFinalQuestion();
    }
  };

  const canProceed = () => {
    const q = diagQuestions[currentDiag];
    return q && (diagAnswers[q.id] || []).length > 0;
  };

  // STEP 3 -> 4: Generate final question based on diagnosis
  const generateFinalQuestion = async () => {
    setStep("generating");

    const diagSummary = diagQuestions.map((q) => {
      const answers = diagAnswers[q.id] || [];
      return `질문: ${q.question}\n학생 선택: ${answers.join(", ")}`;
    }).join("\n\n");

    const sys = `당신은 수학 질문 작성 전문가입니다. 학생이 수학 문제 사진을 올리고, 진단 질문에 답변했습니다.
이 정보를 바탕으로 선생님이 보고 바로 이해할 수 있는 명확한 질문을 작성해주세요.

질문은 다음을 포함해야 합니다:
- 학생이 정확히 어디서 막혔는지
- 어떤 개념이 헷갈리는지
- 어떤 도움이 필요한지

JSON으로만 반환:
{
  "title": "질문 제목 (한 줄 요약, 20자 이내)",
  "body": "질문 본문 (상세하고 구체적으로, 3~5문장)",
  "tags": ["관련 개념 태그1", "태그2"]
}
JSON만 반환하세요.`;

    const content = [
      { type: "image", source: { type: "base64", media_type: imageData.mediaType, data: imageData.base64 } },
      { type: "text", text: `문제 분석 정보:\n주제: ${analysisInfo?.topic || "수학"}\n문제 요약: ${analysisInfo?.problemSummary || ""}\n\n학생 진단 결과:\n${diagSummary}\n\n위 정보를 바탕으로 질문을 작성해주세요.` },
    ];

    const result = await callClaude(sys, content);
    if (result) {
      try {
        const clean = result.replace(/```json|```/g, "").trim();
        const parsed = JSON.parse(clean);
        setTitle(parsed.title || "");
        setBody(parsed.body || "");
        setTags(parsed.tags || []);
        setStep("review");
      } catch {
        setBody(result);
        setStep("review");
      }
    }
  };

  const submit = () => {
    if (!title.trim()) return;
    onSubmit({
      id: Date.now().toString(),
      title, body, subject, image, imageData, tags,
      diagnosis: { questions: diagQuestions, answers: diagAnswers, analysis: analysisInfo },
      date: new Date().toLocaleDateString("ko-KR"),
      answered: false, answer: null,
    });
  };

  const stepIdx = WIZARD_STEPS.indexOf(step);
  const progress = Math.max(0, ((stepIdx) / (WIZARD_STEPS.length - 1)) * 100);

  return (
    <div style={S.content}>
      <button style={S.backBtn} onClick={onBack}><I.Back /> 돌아가기</button>

      {/* Progress */}
      <div style={S.progressContainer}>
        <div style={S.progressTrack}>
          <div style={{ ...S.progressFill, width: `${progress}%` }} />
        </div>
        <div style={S.progressLabels}>
          {WIZARD_STEPS.map((ws, i) => (
            <div key={ws} style={{ ...S.progressStep, color: i <= stepIdx ? "#6366f1" : "#cbd5e1", fontWeight: i === stepIdx ? 700 : 400 }}>
              <div style={{ ...S.progressDot, background: i <= stepIdx ? "#6366f1" : "#e2e8f0", transform: i === stepIdx ? "scale(1.3)" : "scale(1)" }}>
                {i < stepIdx && <I.Check />}
              </div>
              <span style={{ fontSize: 11, marginTop: 4 }}>{STEP_LABELS[i]}</span>
            </div>
          ))}
        </div>
      </div>

      {/* STEP: Upload */}
      {step === "upload" && (
        <div style={S.wizardCard}>
          <div style={S.wizardHeader}>
            <div style={S.wizardIconWrap}><I.Camera /></div>
            <div>
              <h3 style={S.wizardTitle}>문제 사진을 올려주세요</h3>
              <p style={S.wizardDesc}>AI가 문제를 분석하고 어떤 점이 어려운지 물어볼게요</p>
            </div>
          </div>
          <div style={S.uploadZone} onClick={() => fileRef.current?.click()}>
            {image ? (
              <img src={image} alt="문제" style={S.previewImg} />
            ) : (
              <div style={S.uploadPlaceholder}>
                <div style={S.uploadIconCircle}><I.Camera /></div>
                <span style={{ marginTop: 12, color: "#64748b", fontSize: 14 }}>클릭하여 사진 선택</span>
                <span style={{ color: "#94a3b8", fontSize: 12, marginTop: 4 }}>JPG, PNG 지원</span>
              </div>
            )}
            <input ref={fileRef} type="file" accept="image/*" onChange={handleImage} style={{ display: "none" }} />
          </div>
          {image && (
            <button style={S.nextBtn} onClick={startAnalysis}>
              <I.Brain /> AI 문제 분석 시작 <I.ChevRight />
            </button>
          )}
        </div>
      )}

      {/* STEP: Analyzing */}
      {step === "analyzing" && (
        <div style={S.wizardCard}>
          <div style={S.loaderCenter}>
            <div style={S.pulseRing}>
              <div style={S.pulseCore}><I.Brain /></div>
            </div>
            <h3 style={{ ...S.wizardTitle, textAlign: "center", marginTop: 24 }}>문제를 분석하고 있어요</h3>
            <p style={{ ...S.wizardDesc, textAlign: "center" }}>어떤 단원인지, 어디서 막힐 수 있는지 파악 중...</p>
          </div>
        </div>
      )}

      {/* STEP: Diagnose */}
      {step === "diagnose" && diagQuestions.length > 0 && (
        <div style={S.wizardCard}>
          {analysisInfo && (
            <div style={S.analysisBar}>
              <span style={S.analysisTag}>{analysisInfo.topic}</span>
              <span style={S.analysisSummary}>{analysisInfo.problemSummary}</span>
            </div>
          )}
          <div style={S.diagHeader}>
            <div style={S.diagCount}>
              <span style={S.diagCountCurrent}>{currentDiag + 1}</span>
              <span style={S.diagCountTotal}>/ {diagQuestions.length}</span>
            </div>
            <h3 style={S.diagQuestion}>{diagQuestions[currentDiag].question}</h3>
            <p style={S.diagHint}>
              {diagQuestions[currentDiag].multi ? "해당하는 것을 모두 선택하세요" : "하나를 선택하세요"}
            </p>
          </div>
          <div style={S.optionsList}>
            {diagQuestions[currentDiag].options.map((opt, i) => {
              const qId = diagQuestions[currentDiag].id;
              const isSelected = (diagAnswers[qId] || []).includes(opt);
              const isMulti = diagQuestions[currentDiag].multi;
              return (
                <button key={i}
                  style={{
                    ...S.optionBtn,
                    background: isSelected ? "linear-gradient(135deg, #eef2ff, #e0e7ff)" : "#fff",
                    borderColor: isSelected ? "#818cf8" : "#e2e8f0",
                    color: isSelected ? "#4338ca" : "#334155",
                  }}
                  onClick={() => isMulti ? toggleAnswer(qId, opt) : selectSingle(qId, opt)}
                  onMouseEnter={(e) => { if (!isSelected) e.currentTarget.style.borderColor = "#a5b4fc"; }}
                  onMouseLeave={(e) => { if (!isSelected) e.currentTarget.style.borderColor = "#e2e8f0"; }}>
                  <div style={{
                    ...S.optionCheck,
                    borderRadius: isMulti ? 6 : "50%",
                    background: isSelected ? "#6366f1" : "#fff",
                    borderColor: isSelected ? "#6366f1" : "#cbd5e1",
                  }}>
                    {isSelected && <I.Check />}
                  </div>
                  <span style={{ flex: 1 }}>{opt}</span>
                  {isSelected && <div style={S.optionPulse} />}
                </button>
              );
            })}
          </div>
          <button style={{ ...S.nextBtn, opacity: canProceed() ? 1 : 0.4, pointerEvents: canProceed() ? "auto" : "none" }} onClick={nextDiag}>
            {currentDiag < diagQuestions.length - 1 ? (
              <><span>다음 질문</span> <I.ChevRight /></>
            ) : (
              <><I.Wand /> <span>질문 자동 생성하기</span></>
            )}
          </button>
        </div>
      )}

      {/* STEP: Generating */}
      {step === "generating" && (
        <div style={S.wizardCard}>
          <div style={S.loaderCenter}>
            <div style={S.pulseRing}>
              <div style={S.pulseCore}><I.Wand /></div>
            </div>
            <h3 style={{ ...S.wizardTitle, textAlign: "center", marginTop: 24 }}>질문을 생성하고 있어요</h3>
            <p style={{ ...S.wizardDesc, textAlign: "center" }}>선택한 답변을 바탕으로 최적의 질문을 만들고 있어요...</p>
            <div style={S.selectedSummary}>
              {diagQuestions.map((q) => {
                const answers = diagAnswers[q.id] || [];
                if (answers.length === 0) return null;
                return (
                  <div key={q.id} style={S.summaryItem}>
                    <span style={S.summaryQ}>{q.question}</span>
                    <div style={S.summaryTags}>
                      {answers.map((a, i) => <span key={i} style={S.summaryTag}>{a}</span>)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* STEP: Review */}
      {step === "review" && (
        <div style={S.wizardCard}>
          <div style={S.wizardHeader}>
            <div style={{ ...S.wizardIconWrap, background: "#d1fae5", color: "#065f46" }}><I.Check /></div>
            <div>
              <h3 style={S.wizardTitle}>질문이 완성되었어요!</h3>
              <p style={S.wizardDesc}>내용을 확인하고 수정한 뒤 올려주세요</p>
            </div>
          </div>

          {image && <img src={image} alt="" style={{ ...S.previewImg, marginBottom: 16, borderRadius: 12 }} />}

          {tags.length > 0 && (
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 16 }}>
              {tags.map((t, i) => <span key={i} style={S.conceptTag}>#{t}</span>)}
            </div>
          )}

          <div style={S.formGroup}>
            <label style={S.label}>과목</label>
            <select value={subject} onChange={(e) => setSubject(e.target.value)} style={S.select}>
              {["수학", "수학1", "수학2", "미적분", "확률과통계", "기하"].map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div style={S.formGroup}>
            <label style={S.label}>제목</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} style={S.input} placeholder="질문 제목" />
          </div>
          <div style={S.formGroup}>
            <label style={S.label}>질문 내용</label>
            <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={5} style={S.textarea} placeholder="질문 내용" />
          </div>

          {analysisInfo && (
            <div style={S.diagSummaryBox}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#6366f1", marginBottom: 8 }}>🔍 AI 진단 결과</div>
              {diagQuestions.map((q) => {
                const answers = diagAnswers[q.id] || [];
                if (answers.length === 0) return null;
                return (
                  <div key={q.id} style={{ marginBottom: 8 }}>
                    <div style={{ fontSize: 12, color: "#64748b" }}>{q.question}</div>
                    <div style={{ fontSize: 13, color: "#1e293b", fontWeight: 500 }}>{answers.join(", ")}</div>
                  </div>
                );
              })}
            </div>
          )}

          <button style={S.submitBtn} onClick={submit}>
            <I.Send /> 질문 올리기
          </button>
        </div>
      )}
    </div>
  );
}

// ==================== QUESTION DETAIL ====================
function QuestionDetail({ question, role, onBack, onAnswer }) {
  const [answer, setAnswer] = useState("");
  const isTeacher = role === ROLES.TEACHER;

  return (
    <div style={S.content}>
      <button style={S.backBtn} onClick={onBack}><I.Back /> 돌아가기</button>
      <div style={S.detailCard}>
        <div style={S.detailHeader}>
          <span style={S.qSubject}>{question.subject}</span>
          <span style={{ ...S.statusTag, background: question.answered ? "#d1fae5" : "#fef3c7", color: question.answered ? "#065f46" : "#92400e" }}>
            {question.answered ? "✓ 답변 완료" : "⏳ 대기 중"}
          </span>
        </div>
        <h2 style={S.detailTitle}>{question.title}</h2>
        {question.image && <img src={question.image} alt="" style={S.detailImg} />}
        {question.tags?.length > 0 && (
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
            {question.tags.map((t, i) => <span key={i} style={S.conceptTag}>#{t}</span>)}
          </div>
        )}
        <p style={S.detailBody}>{question.body}</p>

        {isTeacher && question.diagnosis?.analysis && (
          <div style={S.diagSummaryBox}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "#6366f1", marginBottom: 8 }}>🔍 학생 진단 정보</div>
            <div style={{ fontSize: 12, color: "#64748b", marginBottom: 4 }}>단원: {question.diagnosis.analysis.topic}</div>
            {question.diagnosis.questions?.map((q) => {
              const answers = question.diagnosis.answers?.[q.id] || [];
              if (answers.length === 0) return null;
              return (
                <div key={q.id} style={{ marginBottom: 6 }}>
                  <div style={{ fontSize: 12, color: "#64748b" }}>{q.question}</div>
                  <div style={{ fontSize: 13, color: "#1e293b", fontWeight: 500 }}>{answers.join(", ")}</div>
                </div>
              );
            })}
          </div>
        )}
        <div style={S.detailDate}>{question.date}</div>
      </div>

      {question.answered && question.answer && (
        <div style={S.answerBox}>
          <div style={S.answerLabel}><I.Check /> 선생님 풀이</div>
          <div style={S.answerText}>{question.answer}</div>
        </div>
      )}

      {isTeacher && !question.answered && (
        <div style={S.answerForm}>
          <label style={S.label}>풀이 작성</label>
          <textarea value={answer} onChange={(e) => setAnswer(e.target.value)} rows={6} placeholder="학생에게 풀이를 설명해주세요..." style={S.textarea} />
          <button style={{ ...S.primaryBtn, background: "#10b981", width: "100%", justifyContent: "center", padding: "14px 0", marginTop: 12 }}
            onClick={() => { if (answer.trim()) onAnswer(question.id, answer); }}>
            <I.Send /> 풀이 전송
          </button>
        </div>
      )}
    </div>
  );
}

// ==================== RECOMMEND PROBLEMS ====================
function RecommendProblems({ onBack }) {
  const [image, setImage] = useState(null);
  const [imageData, setImageData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [problems, setProblems] = useState(null);
  const [selected, setSelected] = useState([]);
  const [sent, setSent] = useState(false);
  const fileRef = useRef();

  const handleImage = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setImage(ev.target.result);
      setImageData({ base64: ev.target.result.split(",")[1], mediaType: file.type || "image/jpeg" });
    };
    reader.readAsDataURL(file);
  };

  const recommend = async () => {
    if (!imageData) return;
    setLoading(true);
    const sys = `당신은 수학 교육 전문가입니다. 주어진 수학 문제 사진을 분석하고, 비슷한 유형의 연습 문제 5개를 생성하세요.
난이도를 다양하게 (쉬움/보통/어려움).
JSON 배열로 반환: [{"id":1,"difficulty":"쉬움","problem":"문제 내용","hint":"풀이 힌트","topic":"관련 단원"}]
JSON만 반환하세요.`;
    const content = [
      { type: "image", source: { type: "base64", media_type: imageData.mediaType, data: imageData.base64 } },
      { type: "text", text: "이 문제와 비슷한 유형의 연습 문제 5개를 추천해주세요." },
    ];
    const result = await callClaude(sys, content);
    if (result) {
      try { setProblems(JSON.parse(result.replace(/```json|```/g, "").trim())); }
      catch { setProblems(null); }
    }
    setLoading(false);
  };

  const toggle = (id) => setSelected((p) => p.includes(id) ? p.filter((x) => x !== id) : [...p, id]);
  const sendToStudents = () => { setSent(true); setTimeout(() => setSent(false), 3000); };
  const dc = { "쉬움": { bg: "#d1fae5", fg: "#065f46" }, "보통": { bg: "#dbeafe", fg: "#1d4ed8" }, "어려움": { bg: "#fee2e2", fg: "#991b1b" } };

  return (
    <div style={S.content}>
      <button style={S.backBtn} onClick={onBack}><I.Back /> 돌아가기</button>
      <h2 style={S.createTitle}>비슷한 문제 추천</h2>
      <p style={{ color: "#64748b", fontSize: 14, marginBottom: 20 }}>문제 사진을 올리면 AI가 비슷한 유형의 문제를 추천합니다</p>

      <div style={S.uploadZone} onClick={() => fileRef.current?.click()}>
        {image ? <img src={image} alt="" style={S.previewImg} /> : (
          <div style={S.uploadPlaceholder}>
            <div style={S.uploadIconCircle}><I.Camera /></div>
            <span style={{ marginTop: 12, color: "#64748b", fontSize: 14 }}>기준 문제 사진 업로드</span>
          </div>
        )}
        <input ref={fileRef} type="file" accept="image/*" onChange={handleImage} style={{ display: "none" }} />
      </div>

      {image && !problems && (
        <button style={S.aiBtn} onClick={recommend} disabled={loading}>
          <I.Sparkle /> {loading ? "AI 추천 생성 중..." : "비슷한 문제 추천받기"}
        </button>
      )}

      {loading && <div style={S.loaderCenter}><div style={S.spinner} /><p style={{ color: "#64748b", marginTop: 12 }}>문제를 분석하고 추천 중...</p></div>}

      {problems && (
        <>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: "#0f172a", margin: 0 }}>추천 문제 ({problems.length}개)</h3>
            {selected.length > 0 && (
              <button style={{ ...S.primaryBtn, background: "#10b981", fontSize: 13 }} onClick={sendToStudents}>
                <I.Send /> {selected.length}개 전송
              </button>
            )}
          </div>
          {sent && <div style={S.toast}>✓ 선택한 문제가 학생에게 전송되었습니다!</div>}
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {problems.map((p) => {
              const c = dc[p.difficulty] || dc["보통"];
              const sel = selected.includes(p.id);
              return (
                <div key={p.id} style={{ ...S.problemCard, border: sel ? "2px solid #10b981" : "2px solid transparent", background: sel ? "#f0fdf4" : "#fff" }}
                  onClick={() => toggle(p.id)}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <span style={{ ...S.diffTag, background: c.bg, color: c.fg }}>{p.difficulty}</span>
                      <span style={{ fontSize: 12, color: "#94a3b8" }}>{p.topic}</span>
                    </div>
                    <div style={{ ...S.checkboxIcon, background: sel ? "#10b981" : "#fff", borderColor: sel ? "#10b981" : "#cbd5e1" }}>
                      {sel && <I.Check />}
                    </div>
                  </div>
                  <p style={{ fontSize: 14, color: "#1e293b", lineHeight: 1.6, margin: 0 }}>{p.problem}</p>
                  <p style={{ fontSize: 12, color: "#94a3b8", marginTop: 8, margin: "8px 0 0" }}>💡 힌트: {p.hint}</p>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

// ==================== STYLES ====================
const S = {
  app: { fontFamily: "'Pretendard', 'Noto Sans KR', -apple-system, sans-serif", maxWidth: 640, margin: "0 auto", minHeight: "100vh", background: "#f8fafc" },
  roleContainer: { minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(145deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)", padding: 24 },
  roleInner: { textAlign: "center", width: "100%", maxWidth: 480 },
  logoMark: { fontSize: 56, fontWeight: 900, color: "#818cf8", fontFamily: "'Georgia', serif", marginBottom: 8, textShadow: "0 0 40px rgba(129,140,248,0.4)" },
  roleTitle: { fontSize: 28, fontWeight: 800, color: "#f1f5f9", margin: "0 0 4px" },
  roleSubtitle: { fontSize: 14, color: "#64748b", margin: "0 0 40px", letterSpacing: 2, textTransform: "uppercase" },
  roleCards: { display: "flex", gap: 16, justifyContent: "center", flexWrap: "wrap" },
  roleCard: { background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 16, padding: "36px 32px", cursor: "pointer", width: 200, transition: "all 0.3s ease", textAlign: "center", backdropFilter: "blur(8px)" },
  roleIcon: { fontSize: 40, marginBottom: 16 },
  roleLabel: { fontSize: 20, fontWeight: 700, color: "#f1f5f9", marginBottom: 8 },
  roleDesc: { fontSize: 13, color: "#94a3b8", lineHeight: 1.5 },

  header: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 20px", background: "#fff", position: "sticky", top: 0, zIndex: 10 },
  headerLeft: { display: "flex", alignItems: "center", gap: 10 },
  headerLogo: { fontSize: 24, fontWeight: 900, color: "#818cf8", fontFamily: "'Georgia', serif" },
  headerTitleText: { fontSize: 16, fontWeight: 700, color: "#0f172a" },
  headerRight: { display: "flex", alignItems: "center", gap: 10 },
  roleBadge: { fontSize: 12, fontWeight: 600, padding: "4px 10px", borderRadius: 20 },
  switchBtn: { fontSize: 12, color: "#64748b", background: "none", border: "1px solid #e2e8f0", borderRadius: 8, padding: "6px 12px", cursor: "pointer" },

  content: { padding: 20 },
  listHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, flexWrap: "wrap", gap: 8 },
  listTitle: { fontSize: 20, fontWeight: 800, color: "#0f172a", display: "flex", alignItems: "center", gap: 8, margin: 0 },
  countBadge: { fontSize: 12, fontWeight: 700, background: "#818cf8", color: "#fff", borderRadius: 12, padding: "2px 10px" },
  primaryBtn: { display: "inline-flex", alignItems: "center", gap: 6, color: "#fff", border: "none", borderRadius: 10, padding: "10px 18px", fontSize: 14, fontWeight: 600, cursor: "pointer", transition: "all 0.2s" },
  empty: { textAlign: "center", padding: "60px 0" },

  questionGrid: { display: "flex", flexDirection: "column", gap: 12 },
  qCard: { display: "flex", gap: 14, background: "#fff", border: "1px solid #e2e8f0", borderRadius: 14, overflow: "hidden", cursor: "pointer", textAlign: "left", transition: "all 0.2s", padding: 0, width: "100%" },
  qThumb: { width: 100, height: 100, objectFit: "cover", flexShrink: 0 },
  qCardBody: { padding: "14px 14px 14px 0", flex: 1, minWidth: 0 },
  qSubject: { fontSize: 11, fontWeight: 700, color: "#818cf8", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 4 },
  qTitleText: { fontSize: 15, fontWeight: 700, color: "#0f172a", marginBottom: 4, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" },
  qExcerpt: { fontSize: 13, color: "#64748b", marginBottom: 8, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" },
  qMeta: { display: "flex", justifyContent: "space-between", alignItems: "center" },
  statusTag: { fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 6 },
  qDate: { fontSize: 11, color: "#94a3b8" },

  // Wizard
  progressContainer: { marginBottom: 24 },
  progressTrack: { height: 4, background: "#e2e8f0", borderRadius: 4, overflow: "hidden", marginBottom: 12 },
  progressFill: { height: "100%", background: "linear-gradient(90deg, #818cf8, #6366f1)", borderRadius: 4, transition: "width 0.5s ease" },
  progressLabels: { display: "flex", justifyContent: "space-between" },
  progressStep: { display: "flex", flexDirection: "column", alignItems: "center", transition: "all 0.3s", flex: 1 },
  progressDot: { width: 20, height: 20, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", transition: "all 0.3s", fontSize: 10 },

  wizardCard: { background: "#fff", borderRadius: 16, padding: 24, border: "1px solid #e2e8f0", boxShadow: "0 2px 12px rgba(0,0,0,0.03)" },
  wizardHeader: { display: "flex", gap: 14, alignItems: "flex-start", marginBottom: 20 },
  wizardIconWrap: { width: 40, height: 40, borderRadius: 12, background: "#eef2ff", display: "flex", alignItems: "center", justifyContent: "center", color: "#6366f1", flexShrink: 0 },
  wizardTitle: { fontSize: 18, fontWeight: 700, color: "#0f172a", margin: 0 },
  wizardDesc: { fontSize: 13, color: "#64748b", margin: "4px 0 0" },

  uploadZone: { border: "2px dashed #cbd5e1", borderRadius: 14, textAlign: "center", cursor: "pointer", marginBottom: 16, transition: "all 0.2s", background: "#fafbfc", overflow: "hidden" },
  uploadPlaceholder: { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "40px 20px" },
  uploadIconCircle: { width: 56, height: 56, borderRadius: "50%", background: "#eef2ff", display: "flex", alignItems: "center", justifyContent: "center", color: "#6366f1" },
  previewImg: { width: "100%", maxHeight: 260, objectFit: "contain" },

  nextBtn: { display: "flex", alignItems: "center", justifyContent: "center", gap: 8, width: "100%", padding: "14px 0", border: "none", borderRadius: 12, background: "linear-gradient(135deg, #6366f1, #4f46e5)", color: "#fff", fontSize: 15, fontWeight: 600, cursor: "pointer", transition: "all 0.3s", marginTop: 8 },
  submitBtn: { display: "flex", alignItems: "center", justifyContent: "center", gap: 8, width: "100%", padding: "14px 0", border: "none", borderRadius: 12, background: "linear-gradient(135deg, #2563eb, #1d4ed8)", color: "#fff", fontSize: 15, fontWeight: 600, cursor: "pointer", transition: "all 0.3s", marginTop: 8 },

  // Diagnosis
  analysisBar: { background: "#f5f3ff", borderRadius: 10, padding: "10px 14px", marginBottom: 20, display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" },
  analysisTag: { fontSize: 11, fontWeight: 700, color: "#6366f1", background: "#ede9fe", padding: "3px 10px", borderRadius: 6, whiteSpace: "nowrap" },
  analysisSummary: { fontSize: 13, color: "#4c1d95", lineHeight: 1.4 },
  diagHeader: { marginBottom: 20 },
  diagCount: { marginBottom: 8 },
  diagCountCurrent: { fontSize: 28, fontWeight: 800, color: "#6366f1" },
  diagCountTotal: { fontSize: 16, color: "#94a3b8", marginLeft: 4 },
  diagQuestion: { fontSize: 17, fontWeight: 700, color: "#0f172a", margin: "0 0 6px", lineHeight: 1.5 },
  diagHint: { fontSize: 13, color: "#94a3b8", margin: 0 },

  optionsList: { display: "flex", flexDirection: "column", gap: 10, marginBottom: 20 },
  optionBtn: { display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", border: "2px solid", borderRadius: 12, cursor: "pointer", transition: "all 0.2s", fontSize: 14, fontWeight: 500, textAlign: "left", background: "#fff", lineHeight: 1.5 },
  optionCheck: { width: 22, height: 22, border: "2px solid", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", transition: "all 0.2s", flexShrink: 0 },
  optionPulse: { width: 8, height: 8, borderRadius: "50%", background: "#6366f1", flexShrink: 0 },

  diagSummaryBox: { background: "#f5f3ff", borderRadius: 12, padding: 16, marginBottom: 16, border: "1px solid #ede9fe" },

  selectedSummary: { marginTop: 24, textAlign: "left", width: "100%", maxWidth: 400, marginLeft: "auto", marginRight: "auto" },
  summaryItem: { marginBottom: 12 },
  summaryQ: { fontSize: 12, color: "#64748b", display: "block", marginBottom: 4 },
  summaryTags: { display: "flex", flexWrap: "wrap", gap: 6 },
  summaryTag: { fontSize: 12, color: "#4338ca", background: "#eef2ff", padding: "3px 10px", borderRadius: 6 },
  conceptTag: { fontSize: 12, color: "#6366f1", background: "#eef2ff", padding: "3px 10px", borderRadius: 8, fontWeight: 500 },

  loaderCenter: { textAlign: "center", padding: "40px 0" },
  pulseRing: { width: 72, height: 72, borderRadius: "50%", background: "rgba(99,102,241,0.1)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto", animation: "pulse 2s ease-in-out infinite" },
  pulseCore: { width: 48, height: 48, borderRadius: "50%", background: "linear-gradient(135deg, #6366f1, #818cf8)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff" },
  spinner: { width: 32, height: 32, border: "3px solid #e2e8f0", borderTopColor: "#818cf8", borderRadius: "50%", margin: "0 auto", animation: "spin 0.8s linear infinite" },

  backBtn: { display: "inline-flex", alignItems: "center", gap: 6, background: "none", border: "none", color: "#64748b", fontSize: 14, cursor: "pointer", padding: 0, marginBottom: 16 },
  createTitle: { fontSize: 22, fontWeight: 800, color: "#0f172a", margin: "0 0 8px" },
  formGroup: { marginBottom: 16 },
  label: { display: "block", fontSize: 13, fontWeight: 600, color: "#334155", marginBottom: 6 },
  input: { width: "100%", padding: "10px 14px", border: "1px solid #e2e8f0", borderRadius: 10, fontSize: 14, outline: "none", boxSizing: "border-box" },
  select: { width: "100%", padding: "10px 14px", border: "1px solid #e2e8f0", borderRadius: 10, fontSize: 14, outline: "none", boxSizing: "border-box", background: "#fff" },
  textarea: { width: "100%", padding: "10px 14px", border: "1px solid #e2e8f0", borderRadius: 10, fontSize: 14, outline: "none", resize: "vertical", boxSizing: "border-box", fontFamily: "inherit", lineHeight: 1.6 },
  aiBtn: { display: "flex", alignItems: "center", justifyContent: "center", gap: 8, width: "100%", padding: "12px 0", border: "none", borderRadius: 10, background: "linear-gradient(135deg, #818cf8, #6366f1)", color: "#fff", fontSize: 14, fontWeight: 600, cursor: "pointer", marginBottom: 20 },

  detailCard: { background: "#fff", borderRadius: 14, padding: 20, border: "1px solid #e2e8f0", marginBottom: 16 },
  detailHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  detailTitle: { fontSize: 20, fontWeight: 800, color: "#0f172a", margin: "0 0 16px" },
  detailImg: { width: "100%", maxHeight: 300, objectFit: "contain", borderRadius: 10, marginBottom: 16, background: "#f1f5f9" },
  detailBody: { fontSize: 15, color: "#334155", lineHeight: 1.8, margin: "0 0 12px" },
  detailDate: { fontSize: 12, color: "#94a3b8" },

  answerBox: { background: "linear-gradient(135deg, #f0fdf4, #ecfdf5)", borderRadius: 14, padding: 20, border: "1px solid #bbf7d0" },
  answerLabel: { display: "flex", alignItems: "center", gap: 6, fontSize: 14, fontWeight: 700, color: "#065f46", marginBottom: 12 },
  answerText: { fontSize: 15, color: "#1e293b", lineHeight: 1.8, whiteSpace: "pre-wrap" },
  answerForm: { background: "#fff", borderRadius: 14, padding: 20, border: "1px solid #e2e8f0" },

  problemCard: { borderRadius: 14, padding: 16, cursor: "pointer", transition: "all 0.2s", boxShadow: "0 1px 3px rgba(0,0,0,0.04)" },
  diffTag: { fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 6 },
  checkboxIcon: { width: 22, height: 22, borderRadius: 6, border: "2px solid", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", transition: "all 0.2s", flexShrink: 0 },
  toast: { background: "#065f46", color: "#fff", padding: "10px 16px", borderRadius: 10, fontSize: 13, fontWeight: 600, marginBottom: 16, textAlign: "center" },
};

// Inject keyframes
if (typeof document !== "undefined" && !document.getElementById("mathqa-styles-v2")) {
  const el = document.createElement("style");
  el.id = "mathqa-styles-v2";
  el.textContent = `
    @keyframes spin { to { transform: rotate(360deg); } }
    @keyframes pulse { 0%,100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.15); opacity: 0.7; } }
    @import url('https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css');
    * { box-sizing: border-box; }
    input:focus, textarea:focus, select:focus { border-color: #818cf8 !important; }
    button:active { transform: scale(0.98); }
  `;
  document.head.appendChild(el);
}

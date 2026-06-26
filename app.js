/**
 * 몽글 (Mongle) - app.js
 * 초등학교 5~6학년 감정 케어 에듀테크 웹앱
 */

// ==========================================
// 1. 가상 데이터베이스 (MockDB) 클래스 정의
// ==========================================
class MockDB {
  static KEY = 'mongle_heart_db';

  // 모든 학생 데이터 가져오기
  static getAllData() {
    const data = localStorage.getItem(this.KEY);
    return data ? JSON.parse(data) : {};
  }

  // 특정 학생 데이터 가져오기
  static getStudent(studentKey) {
    const all = this.getAllData();
    return all[studentKey] || { studentKey, history: [] };
  }

  // 특정 학생 데이터 저장하기
  static saveStudent(studentData) {
    const all = this.getAllData();
    all[studentData.studentKey] = studentData;
    localStorage.setItem(this.KEY, JSON.stringify(all));
  }

  // 감정 기록 추가 (score: green=3, yellow=2, red=1)
  static addRecord(studentKey, emotion, score, diary, customDate = null) {
    const student = this.getStudent(studentKey);
    const dateStr = customDate || this.getTodayDateString();
    
    // 이미 오늘 날짜의 기록이 있다면 덮어쓰고, 없으면 새로 추가
    const existingIndex = student.history.findIndex(r => r.date === dateStr);
    const record = { date: dateStr, emotion, score, diary };

    if (existingIndex > -1) {
      student.history[existingIndex] = record;
    } else {
      student.history.push(record);
    }
    
    // 날짜 순 정렬
    student.history.sort((a, b) => new Date(a.date) - new Date(b.date));
    this.saveStudent(student);
  }

  // 오늘 날짜 문자열 구하기 (YYYY-MM-DD)
  static getTodayDateString() {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  // 어제 날짜 문자열 구하기 (YYYY-MM-DD)
  static getYesterdayDateString() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  // 어제(가장 최근 과거) 기록이 '빨강(우울/화남)'이었는지 검사
  static checkLastEmotionIsRed(studentKey) {
    const student = this.getStudent(studentKey);
    if (!student.history || student.history.length === 0) return false;
    
    // 어제 날짜의 기록을 찾거나, 가장 최근 과거 기록을 조회
    const today = this.getTodayDateString();
    const pastHistory = student.history.filter(r => r.date !== today);
    
    if (pastHistory.length === 0) return false;
    
    // 가장 최근의 기록
    const lastRecord = pastHistory[pastHistory.length - 1];
    return lastRecord.emotion === 'red';
  }

  // 테스트용: 어제 날짜의 빨간구름(우울) 데이터 강제 주입
  static injectYesterdayRedRecord(classNo, studentName) {
    const key = `${classNo}_${studentName}`;
    const yesterday = this.getYesterdayDateString();
    this.addRecord(key, 'red', 1, '어제 학교 동아리 활동 중에 친구랑 다퉜다. 너무 속상하고 화가 났다.', yesterday);
  }
  
  // 테스트용: 이전 7일간의 다양한 감정 데이터 랜덤 주입 (캘린더/통계 시각화 확인용)
  static injectSevenDaysData(classNo, studentName) {
    const key = `${classNo}_${studentName}`;
    const emotions = ['green', 'yellow', 'red'];
    const scores = { green: 3, yellow: 2, red: 1 };
    const diaries = {
      green: '급식이 정말 맛있었고 짝꿍이랑 보드게임을 했다. 재미있었다!',
      yellow: '아침에 조금 피곤하고 수업 시간에 졸렸다. 힘이 안 났다.',
      red: '시험 점수가 생각보다 안 나와서 조금 속상하고 우울했다.'
    };

    for (let i = 7; i >= 1; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${day}`;
      
      const randEmotion = emotions[Math.floor(Math.random() * emotions.length)];
      this.addRecord(key, randEmotion, scores[randEmotion], diaries[randEmotion], dateStr);
    }
  }
}

// ==========================================
// 2. 포춘쿠키 리워드 데이터 엔진
// ==========================================
const FORTUNE_MESSAGES = [
  "오늘 너에게 구름 한 조각만큼 커다란 행운이 찾아갈 거야! 🌤️",
  "네가 지은 웃음 한 번이 주변 사람들의 하루를 밝혀줄 거야. 💖",
  "천천히 가도 괜찮아. 오늘의 너는 어제보다 분명히 더 빛나고 있어! ✨",
  "오늘 네 짝꿍이나 친구가 너에게 숨겨둔 사탕을 줄지도 몰라! 🍬",
  "가장 예쁜 생각만 하기! 넌 아주 소중하고 멋진 어린이니까. 🌸",
  "마음속에 작은 초록 불이 켜졌어. 오늘 하루도 평화롭고 포근할 거야. 🌱",
  "조금 지치더라도 괜찮아, 하교 시간의 따스한 햇살이 널 안아줄 테니까! 🌇",
  "선생님은 언제나 네 편이야! 힘든 일이 있다면 언제든 얘기해 줘. 🤗",
  "오늘 네가 할 사소한 다짐이 내일의 멋진 행복으로 돌아올 거야. 🍀",
  "깜짝 놀랄 만큼 재미있는 일이 오늘 수업 시간 중에 생길 거야! 🎈"
];

const TODAY_MISSIONS = [
  "짝꿍에게 먼저 다가가 활기찬 소리로 '안녕!' 하고 인사해 보기 👋",
  "오늘 급식에 나오는 반찬을 남기지 않고 맛있게 먹어 보기 🍱",
  "칠판에 쓰여 있는 글씨를 공책에 가장 예쁜 글씨체로 써 보기 ✏️",
  "우유 급식 상자나 교실 뒤 쓰레기통 주변을 1번 정리해 주기 🧹",
  "지나가는 선생님을 만났을 때 공손하고 밝은 미소로 인사하기 🙇",
  "쉬는 시간에 평소 얘기해 보지 않은 친구에게 소소한 대화 걸기 💬",
  "자신의 서랍과 사물함을 열고 뒹굴러 다니는 연필과 책 정리하기 📚",
  "오늘 하루 동안 친구의 실수를 보면 '괜찮아!'라고 어깨 토닥여주기 🤝",
  "거울을 보면서 나 자신에게 '오늘도 파이팅!' 하고 작게 응원해 주기 😊",
  "수업 중 발표하고 싶은 내용이 생기면 멋지게 손을 들어 발표해 보기 🙋"
];

const LUCKY_COLORS = [
  { name: "민트 그린 (Mint Green)", hex: "#A8E6CF", meaning: "평온하고 든든한 보호막이 되어줄 색" },
  { name: "피치 핑크 (Peach Pink)", hex: "#FFB7B2", meaning: "사랑스러움과 활력을 가득 채워줄 색" },
  { name: "레몬 옐로우 (Lemon Yellow)", hex: "#FFEAA7", meaning: "반짝반짝 아이디어를 피워낼 귀여운 색" },
  { name: "스카이 블루 (Sky Blue)", hex: "#A8DADC", meaning: "답답한 마음을 맑고 시원하게 뚫어줄 색" },
  { name: "연보라 라벤더 (Lavender)", hex: "#E8AEB7", meaning: "지친 마음을 스르륵 위로해 주는 치유의 색" },
  { name: "포근한 크림 (Cream)", hex: "#FFF9E6", meaning: "누구나 안기고 싶은 포근함을 전할 색" },
  { name: "에메랄드 펄 (Emerald)", hex: "#D4A373", meaning: "소중한 우정을 단단하게 묶어줄 우정의 색" }
];

// ==========================================
// 3. 상태 관리 및 UI 요소 바인딩
// ==========================================
const state = {
  currentUser: null,       // { classNo, studentName, key }
  selectedEmotion: null,   // 'green' | 'yellow' | 'red'
  timerInterval: null,
  timeLeft: 180,           // 3분 = 180초
  timerRunning: false
};

// DOM 요소 래퍼
const DOM = {
  // Screens
  screenLogin: document.getElementById('screen-login'),
  screenMain: document.getElementById('screen-main'),
  
  // Login form
  inputClassNo: document.getElementById('input-class-no'),
  inputStudentName: document.getElementById('input-student-name'),
  btnLogin: document.getElementById('btn-login'),
  
  // Dashboard & Main Views
  welcomeBanner: document.getElementById('welcome-banner'),
  dynamicQuestion: document.getElementById('dynamic-question'),
  
  // Timer
  timerText: document.getElementById('timer-text'),
  timerProgress: document.getElementById('timer-progress'),
  
  // Emotion clouds
  clouds: {
    green: document.getElementById('cloud-green'),
    yellow: document.getElementById('cloud-yellow'),
    red: document.getElementById('cloud-red')
  },
  
  // Diary Section
  diarySection: document.getElementById('diary-section'),
  diaryGuideText: document.getElementById('diary-guide-text'),
  diaryTextarea: document.getElementById('diary-textarea'),
  charCounter: document.getElementById('char-counter'),
  btnSubmit: document.getElementById('btn-submit'),
  
  // Tabs & Views
  tabWrite: document.getElementById('tab-write'),
  tabReport: document.getElementById('tab-report'),
  viewWrite: document.getElementById('view-write'),
  viewReport: document.getElementById('view-report'),
  
  // Report Dashboard Elements
  reportGreeting: document.getElementById('report-greeting'),
  recentChart: document.getElementById('recent-chart'),
  calendarGrid: document.getElementById('calendar-grid'),
  aiFeedbackText: document.getElementById('ai-feedback-text'),
  reportTitle: document.getElementById('report-title'),
  
  // Fortune Cookie Modal
  modalCookie: document.getElementById('modal-cookie'),
  cookieWrapper: document.getElementById('cookie-wrapper'),
  cookieLeft: document.querySelector('.cookie-left'),
  cookieRight: document.querySelector('.cookie-right'),
  receiptCard: document.getElementById('receipt-card'),
  
  // Receipt Data Fields
  receiptDate: document.getElementById('receipt-date'),
  receiptStudent: document.getElementById('receipt-student'),
  receiptMessage: document.getElementById('receipt-message'),
  receiptMission: document.getElementById('receipt-mission'),
  receiptColor: document.getElementById('receipt-color'),
  receiptColorName: document.getElementById('receipt-color-name'),
  receiptNumber: document.getElementById('receipt-number'),
  btnCloseReceipt: document.getElementById('btn-close-receipt'),
  
  // Test Controls
  btnTestRed: document.getElementById('btn-test-red'),
  btnTestSeven: document.getElementById('btn-test-seven'),
  testAlert: document.getElementById('test-alert')
};

// ==========================================
// 4. 애플리케이션 초기화 및 이벤트 핸들러
// ==========================================
function init() {
  bindEvents();
  checkAutoLogin();
}

function bindEvents() {
  // 로그인 버튼
  DOM.btnLogin.addEventListener('click', handleLogin);
  
  // 감정 구름 클릭
  Object.keys(DOM.clouds).forEach(emotion => {
    DOM.clouds[emotion].addEventListener('click', () => selectEmotion(emotion));
  });
  
  // 일기 입력 글자 수 세기
  DOM.diaryTextarea.addEventListener('input', handleDiaryInput);
  
  // 제출하기
  DOM.btnSubmit.addEventListener('click', handleSubmit);
  
  // 포춘 쿠키 클릭하여 쪼개기
  DOM.cookieWrapper.addEventListener('click', openFortuneCookie);
  
  // 영수증 모달 닫기
  DOM.btnCloseReceipt.addEventListener('click', closeReceiptAndShowReport);
  
  // 탭 전환
  DOM.tabWrite.addEventListener('click', () => switchTab('write'));
  DOM.tabReport.addEventListener('click', () => switchTab('report'));
  
  // 테스트 데이터 주입용 버튼
  DOM.btnTestRed.addEventListener('click', injectRedTest);
  DOM.btnTestSeven.addEventListener('click', injectSevenTest);
}

// ==========================================
// 5. 비즈니스 로직 구현
// ==========================================

// 자동 로그인 체크 (마지막 유저 세션 유지)
function checkAutoLogin() {
  const savedUser = sessionStorage.getItem('mongle_active_user');
  if (savedUser) {
    const user = JSON.parse(savedUser);
    DOM.inputClassNo.value = user.classNo;
    DOM.inputStudentName.value = user.studentName;
  }
}

// 로그인 실행
function handleLogin() {
  const classNo = DOM.inputClassNo.value.trim();
  const studentName = DOM.inputStudentName.value.trim();
  
  if (!classNo) {
    showToast("반 번호를 입력해 줘! 😊 (예: 5-2-12)");
    DOM.inputClassNo.focus();
    return;
  }
  if (!studentName) {
    showToast("이름을 입력해 줘! 💕");
    DOM.inputStudentName.focus();
    return;
  }
  
  // 세션 정보 등록
  const key = `${classNo}_${studentName}`;
  state.currentUser = { classNo, studentName, key };
  sessionStorage.setItem('mongle_active_user', JSON.stringify(state.currentUser));
  
  // 메인 화면 로드
  enterMainScreen();
}

// 메인 화면 입장
function enterMainScreen() {
  DOM.screenLogin.classList.remove('active');
  DOM.screenMain.classList.add('active');
  
  const user = state.currentUser;
  DOM.welcomeBanner.textContent = `${user.classNo} ${user.studentName} 학생, 안녕!`;
  
  // AI 상태 체크 및 동적 질문 설정
  const isRedYesterday = MockDB.checkLastEmotionIsRed(user.key);
  if (isRedYesterday) {
    DOM.dynamicQuestion.innerHTML = `
      <span class="highlight">${user.studentName}아, 어제 속상한 일은 좀 괜찮아졌어?</span><br>
      오늘의 마음 날씨를 알려줘 ⛅
    `;
    DOM.dynamicQuestion.classList.add('care-mode');
  } else {
    DOM.dynamicQuestion.innerHTML = `
      <span class="highlight">${user.studentName}아, 오늘 기분은 어때?</span><br>
      오늘의 마음 날씨를 알려줘 😊
    `;
    DOM.dynamicQuestion.classList.remove('care-mode');
  }
  
  // UI 초기화
  resetDiaryForm();
  switchTab('write');
  
  // 타이머 작동
  startTimer();
}

// 다이어리 폼 리셋
function resetDiaryForm() {
  state.selectedEmotion = null;
  DOM.diaryTextarea.value = '';
  DOM.charCounter.textContent = '0 / 100';
  DOM.diarySection.classList.remove('visible');
  
  Object.keys(DOM.clouds).forEach(emotion => {
    DOM.clouds[emotion].classList.remove('selected');
    DOM.clouds[emotion].style.transform = 'scale(1)';
  });
}

// 타이머 시작
function startTimer() {
  if (state.timerInterval) clearInterval(state.timerInterval);
  state.timeLeft = 180; // 3분
  state.timerRunning = true;
  updateTimerUI();
  
  state.timerInterval = setInterval(() => {
    state.timeLeft--;
    updateTimerUI();
    
    if (state.timeLeft <= 0) {
      clearInterval(state.timerInterval);
      state.timerRunning = false;
      handleTimerTimeout();
    }
  }, 1000);
}

// 타이머 UI 업데이트
function updateTimerUI() {
  const mins = Math.floor(state.timeLeft / 60);
  const secs = state.timeLeft % 60;
  DOM.timerText.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  
  // 진행 바 링클
  const percent = (state.timeLeft / 180) * 100;
  DOM.timerProgress.style.width = `${percent}%`;
  
  if (state.timeLeft <= 30) {
    DOM.timerText.classList.add('urgent');
    DOM.timerProgress.classList.add('urgent');
  } else {
    DOM.timerText.classList.remove('urgent');
    DOM.timerProgress.classList.remove('urgent');
  }
}

// 3분 타이머 종료 시 대처
function handleTimerTimeout() {
  showToast("⏰ 3분의 아침 조용시간이 끝났어! 적고 있던 마음을 바로 전송할까?");
  // 자동으로 감정이라도 선택했다면 전송할 수 있게 유도
  if (state.selectedEmotion) {
    DOM.btnSubmit.click();
  } else {
    showToast("감정 구름을 선택하고 전송해 줘! 😊");
  }
}

// 감정 구름 선택
function selectEmotion(emotion) {
  state.selectedEmotion = emotion;
  
  // 구름 효과 토글
  Object.keys(DOM.clouds).forEach(key => {
    if (key === emotion) {
      DOM.clouds[key].classList.add('selected');
    } else {
      DOM.clouds[key].classList.remove('selected');
    }
  });
  
  // 가이드라인 및 일기창 설정
  DOM.diarySection.classList.add('visible');
  
  let guide = "그렇게 느낀 이유를 선생님에게만 살짝 들려줄래?";
  if (emotion === 'green') {
    guide = "기분 좋은 오늘 아침! 무슨 행복한 일이 있었는지 선생님께 자랑해 줘! 🎉";
  } else if (emotion === 'yellow') {
    guide = "몸도 마음도 무겁고 불안하구나.. 선생님이 도와줄 수 있게 편하게 적어봐. 🩹";
  } else if (emotion === 'red') {
    guide = "화나거나 속상한 일 때문에 힘들구나. 꾹 참지 말고 솔직하게 털어놓아 봐. 💌";
  }
  
  DOM.diaryGuideText.textContent = guide;
  DOM.diaryTextarea.focus();
}

// 일기 입력 글자 수 감시
function handleDiaryInput() {
  let val = DOM.diaryTextarea.value;
  if (val.length > 100) {
    val = val.substring(0, 100);
    DOM.diaryTextarea.value = val;
  }
  DOM.charCounter.textContent = `${val.length} / 100`;
  
  if (val.length >= 95) {
    DOM.charCounter.style.color = '#ff7675';
  } else {
    DOM.charCounter.style.color = '#a29bfe';
  }
}

// 선생님에게 마음 보내기 (제출)
function handleSubmit() {
  if (!state.selectedEmotion) {
    showToast("오늘의 마음 날씨(구름)를 먼저 선택해 줘! ⛅");
    return;
  }
  
  const diaryText = DOM.diaryTextarea.value.trim();
  const scores = { green: 3, yellow: 2, red: 1 };
  
  // 로컬 DB에 기록 저장
  MockDB.addRecord(
    state.currentUser.key,
    state.selectedEmotion,
    scores[state.selectedEmotion],
    diaryText || "오늘 하루도 파이팅!"
  );
  
  // 타이머 멈춤
  if (state.timerInterval) {
    clearInterval(state.timerInterval);
  }
  
  // 포춘 쿠키 모달 오픈
  prepareFortuneCookie();
}

// ==========================================
// 6. 포춘쿠키 및 리워드 처리
// ==========================================
function prepareFortuneCookie() {
  // 애니메이션 리셋
  DOM.cookieLeft.classList.remove('split');
  DOM.cookieRight.classList.remove('split');
  DOM.receiptCard.classList.remove('show');
  DOM.cookieWrapper.style.pointerEvents = 'auto';
  
  // 모달 띄우기
  DOM.modalCookie.classList.add('active');
}

// 포춘쿠키 쪼개기 애니메이션 트리거
function openFortuneCookie() {
  DOM.cookieWrapper.style.pointerEvents = 'none'; // 다중 클릭 방지
  
  // 쪼개짐 클래스 부여
  DOM.cookieLeft.classList.add('split');
  DOM.cookieRight.classList.add('split');
  
  // 팝용 데이터 매칭
  const randomMsg = FORTUNE_MESSAGES[Math.floor(Math.random() * FORTUNE_MESSAGES.length)];
  const randomMission = TODAY_MISSIONS[Math.floor(Math.random() * TODAY_MISSIONS.length)];
  const randomColor = LUCKY_COLORS[Math.floor(Math.random() * LUCKY_COLORS.length)];
  const randomNumber = Math.floor(Math.random() * 99) + 1;
  
  // 영수증 데이터 쓰기
  const today = new Date();
  DOM.receiptDate.textContent = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')} ${String(today.getHours()).padStart(2, '0')}:${String(today.getMinutes()).padStart(2, '0')}`;
  DOM.receiptStudent.textContent = `${state.currentUser.classNo} ${state.currentUser.studentName}`;
  
  DOM.receiptMessage.textContent = randomMsg;
  DOM.receiptMission.textContent = randomMission;
  
  DOM.receiptColor.style.backgroundColor = randomColor.hex;
  DOM.receiptColorName.textContent = `${randomColor.name} (${randomColor.meaning})`;
  DOM.receiptNumber.textContent = `${randomNumber}번`;
  
  // 0.8초 후 영수증 카드 슬라이드 업
  setTimeout(() => {
    DOM.receiptCard.classList.add('show');
    showToast("🎉 포춘쿠키 속에서 행운이 튀어나왔어!");
  }, 800);
}

// 행운 영수증 닫고 대시보드로 가기
function closeReceiptAndShowReport() {
  DOM.modalCookie.classList.remove('active');
  switchTab('report');
}

// ==========================================
// 7. 대시보드 (보관함) 탭 구현
// ==========================================
function switchTab(tabName) {
  if (tabName === 'write') {
    DOM.tabWrite.classList.add('active');
    DOM.tabReport.classList.remove('active');
    DOM.viewWrite.classList.add('active');
    DOM.viewReport.classList.remove('active');
  } else {
    DOM.tabWrite.classList.remove('active');
    DOM.tabReport.classList.add('active');
    DOM.viewWrite.classList.remove('active');
    DOM.viewReport.classList.add('active');
    
    // 대시보드 정보 갱신
    renderDashboard();
  }
}

// 대시보드 렌더링
function renderDashboard() {
  const user = state.currentUser;
  const studentData = MockDB.getStudent(user.key);
  const history = studentData.history || [];
  
  DOM.reportGreeting.innerHTML = `💚 <span>${user.studentName}</span>이의 예쁜 마음 일기 보관함이야`;
  
  // 1. 최근 7개 기록으로 차트 렌더링
  renderChart(history);
  
  // 2. 이번 달 캘린더 렌더링
  renderCalendar(history);
  
  // 3. AI 상태 진단 및 조언 피드백 생성
  renderAIFeedback(history);
}

// 막대그래프 렌더링 (외부 라이브러리 없음)
function renderChart(history) {
  DOM.recentChart.innerHTML = '';
  
  // 최근 7개만 가져옴
  const recent = history.slice(-7);
  
  if (recent.length === 0) {
    DOM.recentChart.innerHTML = `
      <div class="empty-dashboard-msg">
        <p>아직 쌓인 마음 날씨가 없어! ⛅</p>
        <p>오늘의 기분을 기록하면 여기에 멋진 그래프가 그려져.</p>
      </div>
    `;
    return;
  }
  
  const emotionMap = {
    green: { color: 'var(--green-cloud)', label: '행복/평온', emoji: '🟢' },
    yellow: { color: 'var(--yellow-cloud)', label: '불안/지침', emoji: '🟡' },
    red: { color: 'var(--red-cloud)', label: '화남/슬픔', emoji: '🔴' }
  };
  
  recent.forEach(record => {
    const col = document.createElement('div');
    col.className = 'chart-column';
    
    // 점수별 막대 높이 설정 (1점=33%, 2점=66%, 3점=100%)
    const heightPercent = record.score * 33.3;
    const info = emotionMap[record.emotion] || { color: '#ccc', label: '미상', emoji: '❓' };
    
    // 포맷팅 날짜 (MM/DD)
    const dateObj = new Date(record.date);
    const dateStr = `${dateObj.getMonth() + 1}/${dateObj.getDate()}`;
    
    col.innerHTML = `
      <div class="bar-outer">
        <div class="bar-inner" style="height: ${heightPercent}%; background-color: ${info.color};">
          <span class="bar-score">${record.score}점</span>
        </div>
      </div>
      <div class="chart-label-emoji">${info.emoji}</div>
      <div class="chart-label-date">${dateStr}</div>
    `;
    
    // 툴팁 추가
    col.setAttribute('title', `날짜: ${record.date}\n감정: ${info.label}\n한 줄: ${record.diary}`);
    
    DOM.recentChart.appendChild(col);
  });
}

// 캘린더 렌더링
function renderCalendar(history) {
  DOM.calendarGrid.innerHTML = '';
  
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth(); // 0-indexed
  
  // 헤더 타이틀 갱신
  DOM.reportTitle.textContent = `${year}년 ${month + 1}월 내 마음 캘린더 📅`;
  
  // 캘린더 요일 헤더 그리기
  const weekDays = ['일', '월', '화', '수', '목', '금', '토'];
  weekDays.forEach(day => {
    const el = document.createElement('div');
    el.className = 'calendar-day header';
    el.textContent = day;
    DOM.calendarGrid.appendChild(el);
  });
  
  // 해당 월의 첫 번째 날과 마지막 날 계산
  const firstDayIndex = new Date(year, month, 1).getDay();
  const lastDate = new Date(year, month + 1, 0).getDate();
  
  // 공백 채우기 (첫 주 시작 전까지)
  for (let i = 0; i < firstDayIndex; i++) {
    const emptyCell = document.createElement('div');
    emptyCell.className = 'calendar-day empty';
    DOM.calendarGrid.appendChild(emptyCell);
  }
  
  // 날짜 그리기
  for (let date = 1; date <= lastDate; date++) {
    const dateCell = document.createElement('div');
    dateCell.className = 'calendar-day date-cell';
    
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(date).padStart(2, '0')}`;
    
    // 당일 기록 검사
    const record = history.find(r => r.date === dateStr);
    
    let emojiHtml = '';
    if (record) {
      if (record.emotion === 'green') {
        emojiHtml = '<span class="cal-emoji green">🐱</span>';
        dateCell.classList.add('cal-green');
      } else if (record.emotion === 'yellow') {
        emojiHtml = '<span class="cal-emoji yellow">🐶</span>';
        dateCell.classList.add('cal-yellow');
      } else if (record.emotion === 'red') {
        emojiHtml = '<span class="cal-emoji red">🐰</span>';
        dateCell.classList.add('cal-red');
      }
      
      // 마우스 호버용 툴팁
      dateCell.setAttribute('title', `[${record.date}]\n기분 점수: ${record.score}점\n한 줄 일기: ${record.diary}`);
    }
    
    dateCell.innerHTML = `
      <span class="day-number">${date}</span>
      <div class="emoji-container">${emojiHtml}</div>
    `;
    
    DOM.calendarGrid.appendChild(dateCell);
  }
}

// AI 피드백 텍스트 생성
function renderAIFeedback(history) {
  if (history.length === 0) {
    DOM.aiFeedbackText.textContent = "아직 기록된 마음 날씨가 없어서 AI가 케어 보고서를 작성할 수 없어. 오늘의 첫 기록을 보내줘! 🤗";
    return;
  }
  
  const lastRecord = history[history.length - 1];
  const name = state.currentUser.studentName;
  
  // 통계 계산
  const greenCount = history.filter(r => r.emotion === 'green').length;
  const yellowCount = history.filter(r => r.emotion === 'yellow').length;
  const redCount = history.filter(r => r.emotion === 'red').length;
  
  let feedback = "";
  
  if (lastRecord.emotion === 'red') {
    feedback = `🤖 **AI 마음 돋보기**: ${name}아, 마지막 기록에 마음이 빨간 구름이었네. 속상하고 힘든 마음을 일기장에 예쁘게 털어놓아 줘서 참 고마워. 선생님도 ${name}이의 속상한 이야기를 듣고 마음을 보살펴주려고 해. 오늘은 짝꿍에게 반갑게 인사하며 새로운 에너지를 받아보는 걸 추천할게!`;
  } else if (lastRecord.emotion === 'yellow') {
    feedback = `🤖 **AI 마음 돋보기**: ${name}이의 마음에 노란 구름이 살짝 떠 있는 상태야. 몸이 조금 지치거나 사소한 고민이 생겼을 수 있어. 이럴 땐 가볍게 숨을 크게 세 번 들이마셔 봐. 오늘 영수증 카드에서 추천한 미션을 하나씩 클리어하며 노란 구름을 초록 구름으로 바꿔보자.`;
  } else {
    feedback = `🤖 **AI 마음 돋보기**: 와! ${name}이의 마음에 쨍쨍한 초록 구름(햇살)이 가득 차 있네. 마음 상태가 매우 활기차고 행복해 보여서 선생님도 미소가 지어져. 이 좋은 에너지를 그대로 교실의 친구들에게 전달해 줄 수 있다면, 더욱 멋진 하루가 될 거야.`;
  }
  
  // 전체적인 패턴 피드백 추가
  if (history.length >= 3) {
    if (redCount >= 2) {
      feedback += `\n\n⚠️ **마음 케어 알림**: 최근 며칠 동안 빨간 구름이 여러 번 발견되었어요. 담임 선생님과 함께 따뜻한 차 한 잔을 나누며 조용히 수다를 나누는 시간을 가져보길 권장해요. 선생님은 언제든 네 이야기를 들을 준비가 되어 있단다.`;
    } else if (greenCount >= history.length - 1) {
      feedback += `\n\n🌟 **행복 시그널**: 교실 최고의 긍정 대장! ${name}이는 꾸준하게 마음의 초록 신호를 유지하고 있어요. 오늘 쉬는 시간엔 친구들에게 밝은 미소로 에너지를 나눠주는 행복 메신저가 되어 보아요!`;
    }
  }
  
  // Markdown 형태를 단순 HTML로 치환하여 바인딩
  DOM.aiFeedbackText.innerHTML = feedback
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n\n/g, '<br><br>');
}

// ==========================================
// 8. 테스트 및 디버깅 도구 (심사위원용)
// ==========================================
function injectRedTest() {
  const user = state.currentUser;
  if (!user) {
    showToast("먼저 학생 번호와 이름을 적고 교실에 입장해 줘!");
    return;
  }
  MockDB.injectYesterdayRedRecord(user.classNo, user.studentName);
  showTestAlert(`🚨 [성공] ${user.studentName}이의 '어제 기록'으로 빨간 구름 데이터가 주입되었습니다! 새로고침 또는 재로그인을 하시면 질문이 동적으로 위로 질문으로 바뀝니다!`);
}

function injectSevenTest() {
  const user = state.currentUser;
  if (!user) {
    showToast("먼저 학생 번호와 이름을 적고 교실에 입장해 줘!");
    return;
  }
  MockDB.injectSevenDaysData(user.classNo, user.studentName);
  showTestAlert(`🌟 [성공] ${user.studentName}이의 '최근 7일간 기록'에 랜덤 감정 데이터가 채워졌습니다! '내 마음 보관함' 탭에서 달력과 그래프를 바로 확인하세요!`);
  // 만약 보관함 탭 활성화 상태면 즉시 리렌더링
  if (DOM.tabReport.classList.contains('active')) {
    renderDashboard();
  }
}

function showTestAlert(msg) {
  DOM.testAlert.textContent = msg;
  DOM.testAlert.classList.add('show');
  setTimeout(() => {
    DOM.testAlert.classList.remove('show');
  }, 6000);
}

// Toast 메시지
function showToast(message) {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<i class="fas fa-heart"></i> ${message}`;
  
  container.appendChild(toast);
  
  // 3초 후 삭제
  setTimeout(() => {
    toast.style.animation = 'fadeOut 0.5s forwards';
    setTimeout(() => {
      container.removeChild(toast);
    }, 500);
  }, 3000);
}

// 페이지 로드 시 앱 기동
window.addEventListener('DOMContentLoaded', init);

/**
 * ボイス時報アプリ Logic
 * ・現在時刻表示
 * ・次のターゲット時刻（xx:00 or xx:50）までのカウントダウン
 * ・Web Speech APIによる読み上げ
 */

const currentTimeEl = document.getElementById('currentTime');
const nextAlertInfoEl = document.getElementById('nextAlertInfo');
const countdownEl = document.getElementById('countdown');
const toggleBtn = document.getElementById('toggleSoundBtn');
const btnIcon = toggleBtn.querySelector('.icon');
const btnText = toggleBtn.querySelector('.text');

let isSoundOn = false;
let lastAnnouncedMinute = -1; // 重複読み上げ防止用

// 音声読み上げ関数
function speak(text) {
    if (!isSoundOn) return;

    // ブラウザの読み上げ機能を利用
    const uttr = new SpeechSynthesisUtterance(text);
    uttr.lang = 'ja-JP';
    uttr.rate = 1.0; // 速度
    uttr.pitch = 1.0; // 高さ
    window.speechSynthesis.speak(uttr);
}

// 時刻フォーマット (ゼロ埋め)
function pad(num) {
    return num.toString().padStart(2, '0');
}

// カウントダウンと状態更新のメインループ
function updateTime() {
    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const seconds = now.getSeconds();

    // 1. 現在時刻表示
    currentTimeEl.textContent = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;

    // 2. 次のターゲット時刻を計算（00分 または 50分）
    // 次に来るのが 50分 なのか 00分(翌時) なのか判定
    let nextTargetDate = new Date(now);
    let targetLabel = '';

    if (minutes < 50) {
        // 次は同時間の 50分（10分前のお知らせ）
        nextTargetDate.setMinutes(50);
        nextTargetDate.setSeconds(0);
        // 表示用に targetLabel を設定（例: "3時の10分前まで"）
        // 実際には「あと10分で○時」と言わせるための予告
        targetLabel = `あと10分で${hours + 1}時のお知らせまで`;
    } else {
        // 次は次の時間の 00分（ジャストのお知らせ）
        nextTargetDate.setHours(hours + 1);
        nextTargetDate.setMinutes(0);
        nextTargetDate.setSeconds(0);
        targetLabel = `${hours + 1}時のお知らせまで`;
    }

    // 差分計算
    const diff = nextTargetDate - now; // ミリ秒
    if (diff > 0) {
        const diffTotalSeconds = Math.floor(diff / 1000);
        const diffMin = Math.floor(diffTotalSeconds / 60);
        const diffSec = diffTotalSeconds % 60;

        nextAlertInfoEl.textContent = targetLabel;
        countdownEl.textContent = `${pad(diffMin)}:${pad(diffSec)}`;
    } else {
        // ジャストタイミングなど
        countdownEl.textContent = "00:00";
    }

    // 3. 音声アナウンス判定
    // 重複防止のため lastAnnouncedMinute をチェック
    if (minutes !== lastAnnouncedMinute && seconds === 0) {
        if (minutes === 0) {
            // ジャスト 00分
            speak(`只今の時刻は、${hours}時です。`);
            lastAnnouncedMinute = minutes;
        } else if (minutes === 50) {
            // 50分（10分前）
            // 次の時間を計算（24時表記考慮はDateがやってくれるが、一応単純加算）
            let nextHour = hours + 1;
            if (nextHour > 23) nextHour = 0;

            speak(`あと、10分で、${nextHour}時です。`);
            lastAnnouncedMinute = minutes;
        }
    }
}

// トグルボタン処理
toggleBtn.addEventListener('click', () => {
    isSoundOn = !isSoundOn;

    if (isSoundOn) {
        // ONにする
        toggleBtn.classList.remove('off');
        toggleBtn.classList.add('on');
        btnIcon.textContent = '🔊';
        btnText.textContent = '音声ON';

        // 初回動作確認も兼ねて空振りさせる（モバイル等でのブロック解除ハック）
        // ※今回はPC想定だが念のため
        const uttr = new SpeechSynthesisUtterance('');
        window.speechSynthesis.speak(uttr);

        speak('時報をオンにしました。');
    } else {
        // OFFにする
        toggleBtn.classList.remove('on');
        toggleBtn.classList.add('off');
        btnIcon.textContent = '🔇';
        btnText.textContent = '音声OFF';

        // 読み上げキャンセル
        window.speechSynthesis.cancel();
    }
});

// 開始
setInterval(updateTime, 1000);
updateTime(); // 初回即時実行

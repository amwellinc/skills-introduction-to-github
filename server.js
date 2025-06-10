const express = require('express');
const app = express();
const PORT = process.env.PORT || 3000;

// Removed: const PdfPrinter = require('pdfmake');
// Removed: const nodemailer = require('nodemailer');
// Removed: const fs = require('fs');

app.use(express.json());

// --- Mock PDFMake Font Setup (Not needed for mock) ---
// let printer; // Not needed for mock

// --- Helper Functions & Data ---
function generateOptions() {
    let options = '';
    for (let i = 1; i <= 10; i++) {
        options += '<option value="' + i + '">' + i + '</option>';
    }
    return options;
}

const dimensions = [
    { name: "Mental Wellness", id: "mental", q: ["Do you feel mentally stimulated and curious regularly?", "Do you manage mental clutter and maintain focus?", "Do you engage in new learning or problem-solving often?"] },
    { name: "Emotional Wellness", id: "emotional", q: ["Can you name your emotions and express them healthily?", "Do you bounce back from setbacks with resilience?", "Do you experience joy, contentment, or gratitude regularly?"] },
    { name: "Physical Wellness", id: "physical", q: ["Do you feel energetic and physically capable each day?", "Are you getting enough quality sleep and movement?", "Do you listen to your body and give it what it needs?"] },
    { name: "Nutritional Wellness", id: "nutritional", q: ["Are you feeding your body with nutrient-dense foods?", "Do you feel nourished, rather than bloated, tired or imbalanced?", "Do you have regular eating habits that support your health?"] },
    { name: "Social Wellness", id: "social", q: ["Do you feel connected to people who uplift you?", "Do you maintain healthy boundaries and say “no” when needed?", "Are your relationships meaningful and mutually supportive?"] },
    { name: "Environmental Wellness", id: "environmental", q: ["Does your home or work environment feel safe and energizing?", "Do you spend time in nature or clean, natural spaces?", "Are you minimizing exposure to environmental toxins or EMFs?"] },
    { name: "Spiritual Wellness", id: "spiritual", q: ["Do you feel connected to a higher power or universal energy?", "Do you engage in meditation, prayer, or stillness regularly?", "Do you feel your life has meaning or a higher purpose?"] },
    { name: "Financial & Purposeful Living", id: "financial", q: ["Do you feel financially secure and responsible?", "Are you doing work or activities that fulfill you?", "Do you feel in control of your financial direction?"] }
];

let reflectionHtml = '';
dimensions.forEach(dim => {
    reflectionHtml +=
        '<div class="dimension-reflection">' +
            '<h3>' + dim.name + '</h3>' +
            '<div><label for="reason_' + dim.id + '">Why did you rate this score for ' + dim.name + '?</label><textarea id="reason_' + dim.id + '" name="reason_' + dim.id + '" rows="3"></textarea></div>' +
            '<div><label for="action_' + dim.id + '">One small action to improve ' + dim.name + ':</label><textarea id="action_' + dim.id + '" name="action_' + dim.id + '" rows="3"></textarea></div>' +
        '</div>';
});

const htmlContent =
    '<div id="signupSection">' +
        '<h1>Sign Up</h1>' +
        '<form id="signupForm">' +
            '<div><label for="userName">Name:</label><input type="text" id="userName" name="userName" required></div>' +
            '<div><label for="userEmail">Email:</label><input type="email" id="userEmail" name="userEmail" required></div>' +
            '<div><label for="userMobile">Mobile:</label><input type="tel" id="userMobile" name="userMobile" required></div>' +
            '<div><label for="userCountry">Country:</label><input type="text" id="userCountry" name="userCountry" required></div>' +
            '<button type="button" id="signupButton">Sign Up</button>' +
        '</form>' +
    '</div>' +
    '<div id="questionnaireSection" style="display: none;">' +
        '<h2>Wellness Questionnaire</h2>' +
        '<div id="timerDisplay">Time Left: 05:00</div>' +
        dimensions.map((dim, dimIndex) =>
            '<div class="dimension"><h3>' + dim.name + '</h3>' +
            dim.q.map((qText, qIndex) =>
                '<div><label for="' + dim.id + '_q' + (qIndex+1) + '_score">' + qText + '</label><select id="' + dim.id + '_q' + (qIndex+1) + '_score">' + generateOptions() + '</select></div>'
            ).join('') +
            '</div>'
        ).join('') +
        '<button type="button" id="submitAnswersButton">Submit Answers</button>' +
    '</div>' +
    '<div id="chartSection" style="display: none;">' +
        '<h2>Your Wellness Wheel</h2>' +
        '<canvas id="wellnessChart"></canvas>' +
        '<button id="proceedToReflectionButton" style="display: none; margin-top: 20px;">Proceed to Reflection</button>' +
    '</div>' +
    '<div id="reflectionSection" style="display: none;">' +
        '<h2>Wellness Wheel Self-Assessment Workbook</h2>' +
        reflectionHtml +
        '<button id="submitReflectionsButton">Submit Reflections</button>' +
    '</div>';

const cssContent =
    'body { font-family: sans-serif; margin: 20px; background-color: #f4f4f4; color: #333; }\n' +
    '#signupSection, #questionnaireSection, #chartSection, #reflectionSection { background-color: #fff; padding: 20px; margin-bottom: 20px; border-radius: 8px; box-shadow: 0 0 10px rgba(0,0,0,0.1); }\n' +
    'h1, h2, h3 { color: #333; }\n' +
    'label { display: block; margin-bottom: 5px; font-weight: bold; }\n' +
    'input[type="text"], input[type="email"], input[type="tel"], select, textarea { width: calc(100% - 22px); padding: 10px; margin-bottom: 15px; border: 1px solid #ddd; border-radius: 4px; box-sizing: border-box; }\n' +
    'button { background-color: #5cb85c; color: white; padding: 10px 15px; border: none; border-radius: 4px; cursor: pointer; font-size: 16px; margin-top:10px; }\n' +
    'button:hover { background-color: #4cae4c; }\n' +
    '#timerDisplay { font-size: 1.2em; font-weight: bold; margin-bottom: 20px; text-align: right; }\n' +
    '.dimension, .dimension-reflection { margin-bottom: 20px; padding-bottom: 10px; border-bottom: 1px solid #eee; }\n' +
    '.dimension:last-child, .dimension-reflection:last-of-type { border-bottom: none; }\n' +
    '.dimension h3, .dimension-reflection h3 { margin-top: 0; color: #555; }\n' +
    '.dimension div, .dimension-reflection div { margin-bottom: 10px; }\n' +
    '#wellnessChart { max-width: 600px; max-height: 600px; margin: auto; display: block; }\n';

const clientJsContent =
'document.addEventListener(\'DOMContentLoaded\', () => {\n' +
'    const signupSection = document.getElementById(\'signupSection\');\n' +
'    const questionnaireSection = document.getElementById(\'questionnaireSection\');\n' +
'    const chartSection = document.getElementById(\'chartSection\');\n' +
'    const reflectionSection = document.getElementById(\'reflectionSection\');\n' +
'    const signupButton = document.getElementById(\'signupButton\');\n' +
'    const submitAnswersButton = document.getElementById(\'submitAnswersButton\');\n' +
'    const proceedToReflectionButton = document.getElementById(\'proceedToReflectionButton\');\n' +
'    const submitReflectionsButton = document.getElementById(\'submitReflectionsButton\');\n' +
'    const timerDisplay = document.getElementById(\'timerDisplay\');\n' +
'    let currentUserId = null;\n' +
'    let timerInterval = null;\n' +
'    const TIMER_DURATION = 5 * 60;\n' +
'    const clientDimensionsConfig = ' + JSON.stringify(dimensions.map(d => ({id: d.id, name: d.name}))) + ';\n' +
'\n' +
'    const showSection = (section) => { if(section) section.style.display = \'block\'; };\n' +
'    const hideSection = (section) => { if(section) section.style.display = \'none\'; };\n' +
'\n' +
'    signupButton.addEventListener(\'click\', async () => {\n' +
'        const userName = document.getElementById(\'userName\').value;\n' +
'        const userEmail = document.getElementById(\'userEmail\').value;\n' +
'        const userMobile = document.getElementById(\'userMobile\').value;\n' +
'        const userCountry = document.getElementById(\'userCountry\').value;\n' +
'        if (!userName || !userEmail || !userMobile || !userCountry) { alert(\'Please fill in all sign-up fields.\'); return; }\n' +
'        const emailRegex = /^[\\S]+@[\\S]+\\.[\\S]+$/;\n' +
'        if (!emailRegex.test(userEmail)) { alert(\'Please enter a valid email address.\'); return; }\n' +
'        try {\n' +
'            const response = await fetch(\'/api/signup\', { method: \'POST\', headers: { \'Content-Type\': \'application/json\' }, body: JSON.stringify({ name: userName, email: userEmail, mobile: userMobile, country: userCountry }), });\n' +
'            const data = await response.json();\n' +
'            if (response.ok) { currentUserId = data.userId; alert(data.message || \'Signup successful!\'); hideSection(signupSection); showSection(questionnaireSection); startTimer(TIMER_DURATION, timerDisplay); }\n' +
'            else { alert(data.message || \'Signup failed.\'); }\n' +
'        } catch (error) { console.error(\'Signup error:\', error); alert(\'An error occurred during signup.\'); }\n' +
'    });\n' +
'\n' +
'    function startTimer(duration, display) {\n' +
'        let timer = duration, minutes, seconds;\n' +
'        timerInterval = setInterval(() => {\n' +
'            minutes = parseInt(timer / 60, 10); seconds = parseInt(timer % 60, 10);\n' +
'            minutes = minutes < 10 ? "0" + minutes : minutes; seconds = seconds < 10 ? "0" + seconds : seconds;\n' +
'            display.textContent = "Time Left: " + minutes + ":" + seconds;\n' +
'            if (--timer < 0) { clearInterval(timerInterval); alert(\'Time is up! Submitting your answers.\'); submitQuestionnaire(); }\n' +
'        }, 1000);\n' +
'    }\n'+
'\n' +
'    submitAnswersButton.addEventListener(\'click\', () => { clearInterval(timerInterval); submitQuestionnaire(); });\n' +
'\n' +
'    async function submitQuestionnaire() {\n' +
'        if (!currentUserId) { alert(\'User ID not found.\'); return; }\n' +
'        const scoresData = [];\n' +
'        clientDimensionsConfig.forEach(dimConf => {\n' +
'            let dimensionScoreSum = 0; let questionCount = 0;\n' +
'            for (let i = 1; i <= 3; i++) {\n' +
'                const selectElement = document.getElementById(dimConf.id + \'_q\' + i + \'_score\');\n' +
'                if (selectElement) { dimensionScoreSum += parseInt(selectElement.value, 10); questionCount++; }\n' +
'            }\n' +
'            scoresData.push({ dimensionName: dimConf.name, score: questionCount > 0 ? parseFloat((dimensionScoreSum / questionCount).toFixed(1)) : 0 });\n' +
'        });\n' +
'        try {\n' +
'            const response = await fetch(\'/api/submit-scores\', { method: \'POST\', headers: { \'Content-Type\': \'application/json\' }, body: JSON.stringify({ userId: currentUserId, scores: scoresData }), });\n' +
'            const data = await response.json();\n' +
'            if (response.ok) { alert(data.message || \'Scores submitted!\'); hideSection(questionnaireSection); showSection(chartSection); fetchChartDataAndRender(); }\n' +
'            else { alert(data.message || \'Failed to submit scores.\'); }\n' +
'        } catch (error) { console.error(\'Submit scores error:\', error); alert(\'An error occurred.\'); }\n' +
'    }\n' +
'\n' +
'    async function fetchChartDataAndRender() {\n' +
'        if (!currentUserId) { alert(\'User ID is missing.\'); return; }\n' +
'        try {\n' +
'            const response = await fetch(\`/api/chart-data?userId=\${currentUserId}\`);\n' +
'            if (!response.ok) { throw new Error(\'Failed to fetch chart data.\'); }\n' +
'            const chartData = await response.json();\n' +
'            renderWellnessChart(chartData.labels, chartData.scores);\n' +
'            showSection(proceedToReflectionButton);\n' +
'        } catch (error) { console.error(\'Fetch chart data error:\', error); alert(\'Could not load chart data.\'); }\n' +
'    }\n' +
'\n' +
'    proceedToReflectionButton.addEventListener(\'click\', () => { hideSection(chartSection); hideSection(proceedToReflectionButton); showSection(reflectionSection); });\n' +
'\n' +
'    submitReflectionsButton.addEventListener(\'click\', async () => {\n' +
'        if (!currentUserId) { alert(\'User ID not found.\'); return; }\n' +
'        const reflectionsData = [];\n' +
'        clientDimensionsConfig.forEach(dim => {\n' +
'            const reason = document.getElementById(\'reason_\' + dim.id).value;\n' +
'            const action = document.getElementById(\'action_\' + dim.id).value;\n' +
'            reflectionsData.push({ dimensionName: dim.name, reason: reason, action: action });\n' +
'        });\n' +
'        try {\n' +
'            const response = await fetch(\'/api/submit-reflection\', { method: \'POST\', headers: { \'Content-Type\': \'application/json\' }, body: JSON.stringify({ userId: currentUserId, reflections: reflectionsData }), });\n' +
'            const data = await response.json();\n' + // This is from /api/submit-reflection
'            if (response.ok) {\n' +
'                 fetch(\'/api/send-report\', { method: \'POST\', headers: { \'Content-Type\': \'application/json\' }, body: JSON.stringify({ userId: currentUserId }) })\n' +
'                .then(res => res.json())\n' +
'                .then(reportData => { // This is from /api/send-report
'                    let finalMessage = (data.message || \'Reflections submitted.\') + " " + (reportData.message || "");\n' + // Combine messages
'                    if(reportData.previewUrl && reportData.previewUrl !== \'N/A (mock flow)\') { finalMessage += \' Preview email at: \' + reportData.previewUrl; }\n' +
'                    else if (reportData.previewUrl === \'N/A (mock flow)\') { finalMessage += \' (Email preview not applicable for mock.)\'; }\n'+
'                    document.body.innerHTML = \'<h1>Thank You!</h1><p>\' + finalMessage + \'</p>\';\n' +
'                })\n' +
'                .catch(err => { \n' +
'                   console.error(\'Error sending report:\', err);\n' +
'                   document.body.innerHTML = \'<h1>Thank You!</h1><p>\' + (data.message || \'Reflections submitted.\') + \' But there was an issue sending the report email.\</p>\';\n' +
'                });\n' +
'            } else { alert(data.message || \'Failed to submit reflections.\'); }\n' +
'        } catch (error) { console.error(\'Submit reflections error:\', error); alert(\'An error occurred.\'); }\n' +
'    });\n' +
'\n' +
'    function renderWellnessChart(labels, scores) {\n' +
'        const ctx = document.getElementById(\'wellnessChart\').getContext(\'2d\');\n' +
'        if (window.wellnessWheelChart instanceof Chart) { window.wellnessWheelChart.destroy(); }\n'+
'        window.wellnessWheelChart = new Chart(ctx, {\n' +
'            type: \'polarArea\',\n' +
'            data: { labels: labels, datasets: [{ label: \'Wellness Scores\', data: scores, backgroundColor: [\'rgba(255, 99, 132, 0.5)\', \'rgba(54, 162, 235, 0.5)\', \'rgba(255, 206, 86, 0.5)\', \'rgba(75, 192, 192, 0.5)\', \'rgba(153, 102, 255, 0.5)\', \'rgba(255, 159, 64, 0.5)\', \'rgba(199, 199, 199, 0.5)\', \'rgba(83, 102, 255, 0.5)\'], borderColor: [\'rgba(255, 99, 132, 1)\', \'rgba(54, 162, 235, 1)\', \'rgba(255, 206, 86, 1)\', \'rgba(75, 192, 192, 1)\', \'rgba(153, 102, 255, 1)\', \'rgba(255, 159, 64, 1)\', \'rgba(199, 199, 199, 1)\', \'rgba(83, 102, 255, 1)\'], borderWidth: 1 }] },\n' +
'            options: { responsive: true, maintainAspectRatio: false, scales: { r: { angleLines: { display: true }, suggestedMin: 0, suggestedMax: 10, ticks: { stepSize: 1 } } }, plugins: { legend: { position: \'top\' }, title: { display: true, text: \'Your Wellness Wheel Scores\' } } }\n' +
'        });\n' +
'    }\n' +
'});\n';

// --- Mock PDF Generation and Emailing Functions ---
function generatePdfDocDefinition(userData, scoresData, reflectionsData, dimensionsConfig) {
    console.log('[MOCK] generatePdfDocDefinition called for user:', userData.name);
    return {
        mockContent: `PDF definition for ${userData.name} would be created here.`, // Template literal fine here
        generatedAt: new Date().toISOString()
    };
}

async function sendPdfEmail(userEmail, mockPdfData) { // Marked as async
    console.log(`[MOCK] sendPdfEmail called for user: ${userEmail}`); // Template literal fine here
    console.log('[MOCK] PDF data that would be attached (mock buffer):', mockPdfData.toString()); // Log buffer as string
    return {
        success: true,
        message: 'Email sending simulated successfully.',
        previewUrl: 'N/A (mock flow)'
    };
}

// --- Routes ---
const fullHtml =
    '<!DOCTYPE html>' +
    '<html lang="en">' +
    '<head>' +
        '<meta charset="UTF-8">' +
        '<meta name="viewport" content="width=device-width, initial-scale=1.0">' +
        '<title>Wellness Wheel</title>' +
        '<script src="https://cdn.jsdelivr.net/npm/chart.js"></script>' +
        '<style>' + cssContent + '</style>' +
    '</head>' +
    '<body>' +
        htmlContent +
        '<script>' + clientJsContent + '</script>' +
    '</body>' +
    '</html>';

app.get('/', (req, res) => {
    res.send(fullHtml);
});

app.get('/api/chart-data', (req, res) => {
    res.json({
        labels: dimensions.map(d => d.name),
        scores: dimensions.map(() => parseFloat((Math.random() * 9 + 1).toFixed(1)))
    });
});

app.post('/api/submit-reflection', (req, res) => {
    const { userId, reflections } = req.body;
    console.log('[MOCK] Reflections received for userId:', userId); // Added MOCK prefix
    console.log('[MOCK] Reflections:', JSON.stringify(reflections, null, 2));
    if (!userId || !reflections || !Array.isArray(reflections)) {
        return res.status(400).json({ message: 'User ID and valid reflections data are required.' });
    }
    res.status(200).json({ message: "[MOCK] Reflections submitted successfully" }); // Added MOCK prefix
});

app.post('/api/signup', (req, res) => {
    const { name, email, mobile, country } = req.body;
    console.log('Signup data received:', { name, email, mobile, country });
    if (!name || !email || !mobile || !country) {
        return res.status(400).json({ message: 'All fields are required for signup.' });
    }
    const emailRegex = /^[\\S]+@[\\S]+\\.[\\S]+$/;
    if (!emailRegex.test(email)) {
        return res.status(400).json({ message: 'Invalid email format.' });
    }
    res.status(201).json({ userId: "user" + Date.now(), message: "Signup successful. Please proceed to the questionnaire." });
});

app.post('/api/submit-scores', (req, res) => {
    const { userId, scores } = req.body;
    console.log('Scores received for userId:', userId);
    console.log('Scores:', JSON.stringify(scores, null, 2));
     if (!userId || !scores || !Array.isArray(scores) || scores.length === 0) {
        return res.status(400).json({ message: 'User ID and a valid array of scores are required.' });
    }
    res.status(200).json({ message: "Scores submitted successfully. Thank you!" });
});

// --- New/Modified Route for Sending Report (Mocked) ---
app.post('/api/send-report', async (req, res) => { // Marked as async
    const { userId } = req.body;
    console.log(`[MOCK] Received request to send report for userId: ${userId}`);

    const mockUserData = { name: 'Test User ' + userId, email: `user_${userId}@example.com` };
    const mockScoresForPdf = dimensions.map(dim => ({
        dimensionName: dim.name,
        score: parseFloat((Math.random() * 9 + 1).toFixed(1))
    }));
    const mockReflectionsForPdf = dimensions.map(dim => ({
        dimensionName: dim.name,
        reason: `Mock reason for ${dim.name} by ${userId}`,
        action: `Mock action for ${dim.name} by ${userId}`
    }));

    const docDefinitionOutput = generatePdfDocDefinition(mockUserData, mockScoresForPdf, mockReflectionsForPdf, dimensions);
    console.log('[MOCK] PDF Document Definition would be:', docDefinitionOutput);

    const mockPdfBuffer = Buffer.from('This is a mock PDF buffer for user ' + userId);

    const emailResult = await sendPdfEmail(mockUserData.email, mockPdfBuffer);

    if (emailResult.success) {
        res.json({
            message: `[MOCK] Report generated and email simulated for userId: ${userId}.`,
            previewUrl: emailResult.previewUrl
        });
    } else {
        res.status(500).json({ message: '[MOCK] Failed to simulate sending report.' });
    }
});

// --- Server Start ---
app.listen(PORT, () => {
    console.log('Server running on http://localhost:' + PORT);
});

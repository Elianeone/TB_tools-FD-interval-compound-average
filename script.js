let bidders = [];
let selectedRowIndex = -1;

function addBidder() {
    const nameInput = document.getElementById('bidderName');
    const priceInput = document.getElementById('bidderPrice');
    const qualifiedInput = document.getElementById('bidderQualified');
    
    const name = nameInput.value.trim();
    const price = parseFloat(priceInput.value);
    
    if (!name || isNaN(price)) {
        alert('请输入完整的投标人信息');
        return;
    }
    
    const bidder = {
        name: name,
        bidPrice: price,
        isQualified: qualifiedInput.checked,
        isValid: false,
        benchmarkPrice: 0,
        priceScore: 0
    };
    
    bidders.push(bidder);
    refreshBidderList();
    
    nameInput.value = '';
    priceInput.value = '';
}

function deleteBidder() {
    if (selectedRowIndex === -1 || selectedRowIndex >= bidders.length) {
        alert('请先选择要删除的投标人');
        return;
    }
    
    bidders.splice(selectedRowIndex, 1);
    selectedRowIndex = -1;
    refreshBidderList();
}

function clearBidders() {
    if (confirm('确定要清空所有投标人吗？')) {
        bidders = [];
        selectedRowIndex = -1;
        refreshBidderList();
        document.getElementById('resultTable').getElementsByTagName('tbody')[0].innerHTML = '';
        document.getElementById('summary').innerHTML = '';
    }
}

function refreshBidderList() {
    const tbody = document.getElementById('bidderTable').getElementsByTagName('tbody')[0];
    tbody.innerHTML = '';
    
    bidders.forEach((bidder, index) => {
        const row = tbody.insertRow();
        if (index === selectedRowIndex) {
            row.classList.add('selected');
        }
        
        row.onclick = () => selectRow(index);
        
        const nameCell = row.insertCell(0);
        nameCell.textContent = bidder.name;
        
        const priceCell = row.insertCell(1);
        priceCell.textContent = bidder.bidPrice.toFixed(2);
        
        const qualifiedCell = row.insertCell(2);
        qualifiedCell.textContent = bidder.isQualified ? '是' : '否';
    });
}

function selectRow(index) {
    selectedRowIndex = index;
    refreshBidderList();
}

function loadSampleData() {
    const sampleData = [
        { name: '投标人 A', price: 1000000 },
        { name: '投标人 B', price: 1050000 },
        { name: '投标人 C', price: 980000 },
        { name: '投标人 D', price: 1020000 },
        { name: '投标人 E', price: 990000 },
        { name: '投标人 F', price: 1030000 },
        { name: '投标人 G', price: 970000 }
    ];
    
    bidders = sampleData.map(item => ({
        name: item.name,
        bidPrice: item.price,
        isQualified: true,
        isValid: false,
        benchmarkPrice: 0,
        priceScore: 0
    }));
    
    refreshBidderList();
}

function toggleMethod() {
    const method = document.querySelector('input[name="method"]:checked').value;
    const intervalParams = document.getElementById('intervalParams');
    const simpleParams = document.getElementById('simpleParams');
    const compoundParams = document.getElementById('compoundParams');
    
    if (method === 'interval') {
        intervalParams.style.display = 'block';
        simpleParams.style.display = 'none';
        compoundParams.style.display = 'none';
    } else if (method === 'simple') {
        intervalParams.style.display = 'none';
        simpleParams.style.display = 'block';
        compoundParams.style.display = 'none';
    } else {
        intervalParams.style.display = 'none';
        simpleParams.style.display = 'none';
        compoundParams.style.display = 'block';
    }
}

function calculateArithmeticMean(prices) {
    if (prices.length === 0) return 0;
    return prices.reduce((sum, price) => sum + price, 0) / prices.length;
}

function intervalMethod(qualifiedBidders, params) {
    const M = qualifiedBidders.length;
    
    if (M === 0) return [];
    
    let sortedBidders = [...qualifiedBidders].sort((a, b) => a.bidPrice - b.bidPrice);
    let remainingBidders = [];
    let X = 0;
    
    if (M <= 5) {
        remainingBidders = [...sortedBidders];
        X = remainingBidders.length;
    } else if (M <= 10) {
        remainingBidders = M > 2 ? sortedBidders.slice(1, -1) : [...sortedBidders];
        X = remainingBidders.length;
    } else if (M <= 20) {
        remainingBidders = M > 4 ? sortedBidders.slice(2, -2) : [...sortedBidders];
        X = remainingBidders.length;
    } else if (M <= 30) {
        remainingBidders = M > 5 ? sortedBidders.slice(3, -2) : [...sortedBidders];
        X = remainingBidders.length;
    } else {
        remainingBidders = M > 7 ? sortedBidders.slice(4, -3) : [...sortedBidders];
        X = remainingBidders.length;
    }
    
    if (X === 0) {
        remainingBidders = [...sortedBidders];
        X = remainingBidders.length;
    }
    
    const A1 = calculateArithmeticMean(remainingBidders.map(b => b.bidPrice));
    const lowerBound = A1 * (1 + params.W1);
    const upperBound = A1 * (1 + params.W2);
    
    let validBidders = qualifiedBidders.filter(bidder => 
        lowerBound < bidder.bidPrice && bidder.bidPrice < upperBound
    );
    
    validBidders.forEach(b => b.isValid = true);
    
    if (validBidders.length === 0) {
        remainingBidders.forEach(b => b.isValid = true);
        validBidders = [...remainingBidders];
    }
    
    let benchmarkPrice = 0;
    if (validBidders.length > 0) {
        const A2 = calculateArithmeticMean(validBidders.map(b => b.bidPrice));
        benchmarkPrice = A2 * (1 - params.C);
        
        qualifiedBidders.forEach(bidder => {
            bidder.benchmarkPrice = benchmarkPrice;
            if (bidder.isValid) {
                const diff = Math.abs(bidder.bidPrice - benchmarkPrice);
                const n = bidder.bidPrice >= benchmarkPrice ? params.n1 : params.n2;
                let score = 100 - 100 * n * diff / benchmarkPrice;
                bidder.priceScore = Math.max(0, score);
            }
        });
    }
    
    return qualifiedBidders;
}

function simpleMethod(qualifiedBidders, params) {
    const M = qualifiedBidders.length;
    
    if (M === 0) return [];
    
    const benchmarkPrice = calculateArithmeticMean(qualifiedBidders.map(b => b.bidPrice));
    
    qualifiedBidders.forEach(bidder => {
        bidder.benchmarkPrice = benchmarkPrice;
        bidder.isValid = true;
        
        const diff = Math.abs(bidder.bidPrice - benchmarkPrice);
        const n = bidder.bidPrice >= benchmarkPrice ? params.n1 : params.n2;
        let score = 100 - 100 * n * diff / benchmarkPrice;
        bidder.priceScore = Math.max(0, score);
    });
    
    return qualifiedBidders;
}

function compoundMethod(qualifiedBidders, params) {
    const M = qualifiedBidders.length;
    
    if (M === 0) return [];
    
    const A1 = calculateArithmeticMean(qualifiedBidders.map(b => b.bidPrice));
    
    const lowerBound = A1 * (1 + params.w1);
    const upperBound = A1 * (1 + params.w2);
    
    const validBidders = qualifiedBidders.filter(bidder => 
        lowerBound <= bidder.bidPrice && bidder.bidPrice <= upperBound
    );
    
    let benchmarkPrice = 0;
    
    if (validBidders.length > 0) {
        const A2 = calculateArithmeticMean(validBidders.map(b => b.bidPrice));
        benchmarkPrice = A2 * (1 + params.c);
    } else {
        benchmarkPrice = A1 * (1 + params.c);
    }
    
    qualifiedBidders.forEach(bidder => {
        bidder.benchmarkPrice = benchmarkPrice;
        bidder.isValid = true;
        
        const diff = Math.abs(bidder.bidPrice - benchmarkPrice);
        const n = bidder.bidPrice >= benchmarkPrice ? params.n1 : params.n2;
        let score = 100 - 100 * n * diff / benchmarkPrice;
        bidder.priceScore = Math.max(0, score);
    });
    
    return qualifiedBidders;
}

function calculate() {
    const qualifiedBidders = bidders.filter(b => b.isQualified).map(b => ({...b}));
    
    if (qualifiedBidders.length === 0) {
        alert('没有合格的投标人');
        return;
    }
    
    const method = document.querySelector('input[name="method"]:checked').value;
    let results = [];
    let methodName = '';
    
    if (method === 'interval') {
        const W1 = parseFloat(document.getElementById('W1').value);
        const W2 = parseFloat(document.getElementById('W2').value);
        const C = parseFloat(document.getElementById('C').value);
        const n1 = parseFloat(document.getElementById('simple_n1').value);
        const n2 = parseFloat(document.getElementById('simple_n2').value);
        
        const params = { W1, W2, C, n1, n2 };
        results = intervalMethod(qualifiedBidders, params);
        methodName = '区间平均价浮动法';
    } else if (method === 'simple') {
        const n1 = parseFloat(document.getElementById('simple_n1').value);
        const n2 = parseFloat(document.getElementById('simple_n2').value);
        
        const params = { n1, n2 };
        results = simpleMethod(qualifiedBidders, params);
        methodName = '简单算术平均值法';
    } else {
        const w1 = parseFloat(document.getElementById('w1').value);
        const w2 = parseFloat(document.getElementById('w2').value);
        const c = parseFloat(document.getElementById('c').value);
        const n1 = parseFloat(document.getElementById('simple_n1').value);
        const n2 = parseFloat(document.getElementById('simple_n2').value);
        
        const params = { w1, w2, c, n1, n2 };
        results = compoundMethod(qualifiedBidders, params);
        methodName = '区间复合一次平均价法';
    }
    
    showResults(results, methodName);
}

function showResults(results, methodName) {
    const tbody = document.getElementById('resultTable').getElementsByTagName('tbody')[0];
    tbody.innerHTML = '';
    
    const sortedResults = [...results].sort((a, b) => a.bidPrice - b.bidPrice);
    
    let validCount = 0;
    let totalScore = 0;
    let benchmarkPrice = 0;
    
    sortedResults.forEach(bidder => {
        const row = tbody.insertRow();
        
        const nameCell = row.insertCell(0);
        nameCell.textContent = bidder.name;
        
        const priceCell = row.insertCell(1);
        priceCell.textContent = bidder.bidPrice.toFixed(2);
        
        const validCell = row.insertCell(2);
        validCell.textContent = bidder.isValid ? '是' : '否';
        validCell.className = bidder.isValid ? 'valid-yes' : 'valid-no';
        
        const benchmarkCell = row.insertCell(3);
        benchmarkCell.textContent = bidder.benchmarkPrice.toFixed(2);
        
        const scoreCell = row.insertCell(4);
        scoreCell.textContent = bidder.priceScore.toFixed(2);
        
        if (bidder.priceScore >= 90) {
            scoreCell.className = 'score-high';
        } else if (bidder.priceScore >= 70) {
            scoreCell.className = 'score-medium';
        } else {
            scoreCell.className = 'score-low';
        }
        
        if (bidder.isValid) {
            validCount++;
            totalScore += bidder.priceScore;
            benchmarkPrice = bidder.benchmarkPrice;
        }
    });
    
    const summaryDiv = document.getElementById('summary');
    if (validCount > 0) {
        const avgScore = totalScore / validCount;
        summaryDiv.innerHTML = `
            <p><strong>计算方法：</strong>${methodName}</p>
            <p><strong>有效投标人数量：</strong>${validCount}</p>
            <p><strong>基准价：</strong>${benchmarkPrice.toFixed(2)}</p>
            <p><strong>平均价格得分：</strong>${avgScore.toFixed(2)}</p>
        `;
    } else {
        summaryDiv.innerHTML = `<p><strong>计算方法：</strong>${methodName}</p><p>无有效投标人</p>`;
    }
}

window.onload = function() {
    loadSampleData();
    toggleMethod();
};

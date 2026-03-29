// public/js/dealer.js

document.addEventListener('DOMContentLoaded', () => {
    const user = getUser();
    if (!user || user.role !== 'DEALER') {
        window.location.href = '/';
        return;
    }

    document.getElementById('dealerNameNav').textContent = user.name;

    // Navigation logic
    window.showSection = (sectionId) => {
        ['dashboardSection', 'ordersSection', 'newOrderSection', 'chatSection'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.classList.add('hidden');
        });
        const target = document.getElementById(sectionId);
        if (target) target.classList.remove('hidden');
        
        // Update active nav button
        ['nav-dashboard', 'nav-orders', 'nav-newOrder', 'nav-chat'].forEach(id => {
            const btn = document.getElementById(id);
            if (btn) {
                btn.classList.remove('active');
                if(id === 'nav-newOrder') btn.style.color = '#3b82f6';
                else btn.style.color = 'var(--text-muted)';
            }
        });
        
        let activeBtnId = '';
        if (sectionId === 'dashboardSection') activeBtnId = 'nav-dashboard';
        if (sectionId === 'ordersSection') activeBtnId = 'nav-orders';
        if (sectionId === 'newOrderSection') activeBtnId = 'nav-newOrder';
        if (sectionId === 'chatSection') activeBtnId = 'nav-chat';
        
        let activeBtn = document.getElementById(activeBtnId);
        if (activeBtn) {
            activeBtn.classList.add('active');
            activeBtn.style.color = '#fff';
        }

        if (sectionId === 'ordersSection') fetchMyOrders();
        if (sectionId === 'dashboardSection' && window.updateDealerDashboard) window.updateDealerDashboard();
        
        if (sectionId === 'chatSection') {
            refreshDealerMessages();
            if (!window.chatInterval) window.chatInterval = setInterval(refreshDealerMessages, 3000);
        } else {
            if (window.chatInterval) {
                clearInterval(window.chatInterval);
                window.chatInterval = null;
            }
        }
    };

    // Global UI Actions
    window.logout = () => {
        localStorage.clear();
        window.location.href = '/';
    };

    window.toggleTheme = () => {
        const bodyTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = bodyTheme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
    };

    // Calculation Logic
    const calcTriggers = document.querySelectorAll('.calc-trigger');
    const widthEl = document.getElementById('orderWidth');
    const heightEl = document.getElementById('orderHeight');
    const qtyEl = document.getElementById('orderQty');
    const priceM2El = document.getElementById('orderPriceM2');
    const calcAreaEl = document.getElementById('calcArea');
    const calcTotalEl = document.getElementById('calcTotal');
    const warehouseSelectEl = document.getElementById('warehouseProduct');
    const materialNameEl = document.getElementById('materialName');
    const categorySelectEl = document.getElementById('orderCategory');

    window.warehouseProducts = [];

    // Filter products when category changes
    if (categorySelectEl) {
        categorySelectEl.addEventListener('change', () => {
            filterProductsByCategory();
        });
    }

    function filterProductsByCategory() {
        const selectedCat = categorySelectEl ? categorySelectEl.value : '';
        if (!warehouseSelectEl) return;
        
        warehouseSelectEl.innerHTML = '<option value="">-- Mahsulot tanlash --</option>';
        materialNameEl.value = '';
        priceM2El.value = '';
        updateCalculations();

        const filtered = selectedCat 
            ? window.warehouseProducts.filter(p => p.category === selectedCat)
            : window.warehouseProducts;

        if (filtered.length === 0 && selectedCat) {
            warehouseSelectEl.innerHTML = '<option value="">-- Bu kategoriyada mahsulot yo\'q --</option>';
            return;
        }

        filtered.forEach(p => {
            const option = document.createElement('option');
            option.value = p.id;
            option.textContent = `${p.productName} (${p.productCode}) - ${Number(p.price).toLocaleString()} so'm`;
            warehouseSelectEl.appendChild(option);
        });
    }

    const updateCalculations = () => {
        const w = Number(widthEl.value) || 0;
        const h = Number(heightEl.value) || 0;
        const q = Number(qtyEl.value) || 0;
        const p = Number(priceM2El.value) || 0;

        let area = w * h;
        let adjustedArea = area;
        
        if (area > 0 && area < 0.5) adjustedArea = 0.5;
        else if (area > 0.5 && area < 1.0) adjustedArea = 1.0;

        calcAreaEl.textContent = adjustedArea.toFixed(2);
        calcTotalEl.textContent = Number(adjustedArea * p * q).toLocaleString();
    };

    calcTriggers.forEach(el => el.addEventListener('input', updateCalculations));

    if (warehouseSelectEl) {
        warehouseSelectEl.addEventListener('change', (e) => {
            const selectedId = e.target.value;
            const whProduct = window.warehouseProducts.find(p => p.id === selectedId);
            if (whProduct) {
                materialNameEl.value = `${whProduct.productName} (Kodi: ${whProduct.productCode})`;
                priceM2El.value = whProduct.price || 0;
                updateCalculations();
            } else {
                materialNameEl.value = '';
                priceM2El.value = '';
                updateCalculations();
            }
        });
    }

    // Form Submit
    document.getElementById('orderForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const editId = document.getElementById('orderEditId').value;
        const payload = {
            productType: document.getElementById('productType').value,
            materialName: document.getElementById('materialName').value,
            width: widthEl.value,
            height: heightEl.value,
            quantity: qtyEl.value,
            pricePerM2: priceM2El.value
        };

        try {
            if (editId) {
                await fetchAPI(`/orders/${editId}`, { method: 'PUT', body: JSON.stringify(payload) });
                alert('Buyurtma tahrirlandi');
                document.getElementById('cancelEditBtn').click();
            } else {
                await fetchAPI('/orders', { method: 'POST', body: JSON.stringify(payload) });
                alert('Buyurtma qabul qilindi!');
                document.getElementById('orderForm').reset();
                updateCalculations();
            }
            showSection('myOrdersSection');
        } catch (error) {
            alert(error.message);
        }
    });

    // Edit cancel
    document.getElementById('cancelEditBtn').addEventListener('click', () => {
        document.getElementById('orderForm').reset();
        document.getElementById('orderEditId').value = '';
        document.getElementById('cancelEditBtn').classList.add('hidden');
        document.querySelector('#orderForm button[type="submit"]').textContent = "Buyurtmani Saqlash";
        updateCalculations();
    });

    // Load Orders
    async function loadMyOrders() {
        try {
            const orders = await fetchAPI('/orders');            window.myOrdersData = orders || [];
            if (window.updateDealerDashboard) window.updateDealerDashboard();
            
            const tbody = document.getElementById('myOrdersBody');
            if(tbody) tbody.innerHTML = '';
            
            window.myOrdersData.forEach(o => {
                let badgeClass = 'badge-pending';
                let statusUz = 'Kutilmoqda';
                if (o.status === 'CONFIRMED') { badgeClass = 'badge-confirmed'; statusUz = 'Tasdiqlangan'; }
                if (o.status === 'COMPLETED') { badgeClass = 'badge-completed'; statusUz = 'Bajarilgan'; }
                if (o.status === 'REJECTED') { badgeClass = 'badge-danger'; statusUz = 'Bekor qilingan'; }
                
                let rejReasonHTML = (o.status === 'REJECTED' && o.rejectReason) ? `<div style="font-size: 0.75rem; color: var(--danger-color); margin-top: 4px;">Izoh: ${o.rejectReason}</div>` : '';

                let deliveryInfo = '-';
                if (o.deliveryStatus && o.deliveryStatus !== 'Kutilmoqda') {
                    deliveryInfo = `
                        <div style="font-size: 0.8rem;">
                            <div><b>Avtomobil:</b> ${o.deliveryCar || '-'}</div>
                            <div><b>Haydovchi:</b> ${o.deliveryDriver || '-'} <br><a href="tel:${o.deliveryPhone || ''}" style="color: var(--primary-color); text-decoration: none;">📞 ${o.deliveryPhone || '-'}</a></div>
                            <div style="margin-top: 4px;"><b>Holat:</b> <span style="color:var(--primary-color)">${o.deliveryStatus}</span></div>
                        </div>
                    `;
                } else if (o.deliveryCar) {
                     deliveryInfo = `<div style="font-size: 0.8rem;"><b>Avtomobil:</b> ${o.deliveryCar}</div>`;
                }

                let editBtn = o.status === 'PENDING' ? `<button class="btn btn-primary" style="padding: 0.25rem 0.5rem; font-size: 0.75rem" onclick="editOrder('${o.id}')">Tahrirlash</button>` : '';
                
                if (tbody) {
                    tbody.innerHTML += `
                        <tr>
                            <td>${new Date(o.createdAt).toLocaleDateString()}</td>
                            <td>${o.productType === 'Curtain' ? 'Parda' : 'Jalyuzi'}</td>
                            <td>${o.materialName}</td>
                            <td>${o.width} x ${o.height}</td>
                            <td>${o.quantity} ta</td>
                            <td>${o.adjustedArea} m²</td>
                            <td>${Number(o.pricePerM2).toLocaleString()} so'm</td>
                            <td><b>${Number(o.totalPrice).toLocaleString()} so'm</b></td>
                            <td><span class="badge ${badgeClass}">${statusUz}</span>${rejReasonHTML}</td>
                            <td>${deliveryInfo}</td>
                            <td>${editBtn}</td>
                        </tr>
                    `;
                }
            });
        } catch (e) {
            console.error(e);
        }
    }

    window.editOrder = (id) => {
        const order = window.myOrdersData.find(o => o.id === id);
        if (!order) return;

        document.getElementById('orderEditId').value = order.id;
        document.getElementById('productType').value = order.productType;
        materialNameEl.value = order.materialName; // We'll just preserve the string for edits
        
        // Try to pre-select dropdown if we can match it based on string
        const match = window.warehouseProducts.find(p => order.materialName.includes(p.productCode));
        if (match) {
            warehouseSelectEl.value = match.id;
        }

        widthEl.value = order.width;
        heightEl.value = order.height;
        qtyEl.value = order.quantity;
        priceM2El.value = order.pricePerM2;

        document.querySelector('#orderForm button[type="submit"]').textContent = "O'zgarishlarni saqlash";
        document.getElementById('cancelEditBtn').classList.remove('hidden');

        updateCalculations();
        showSection('newOrderSection');
    };

    async function loadWarehouseOptions() {
        try {
            const items = await fetchAPI('/warehouse');
            window.warehouseProducts = items || [];
            filterProductsByCategory();
        } catch (e) {
            console.error(e);
        }
    }

    // Dealer Dashboard stats
    window.updateDealerDashboard = () => {
        let confirmed = 0;
        let completed = 0;
        let totalDebt = 0;

        window.myOrdersData.forEach(o => {
            if (o.status === 'CONFIRMED') confirmed++;
            if (o.status === 'COMPLETED') completed++;
            
            // Assume unpaid orders are debt if not completed yet? 
            // Better to display their overall sum of confirmed+completed:
            if (o.status !== 'PENDING' && o.status !== 'REJECTED') {
                totalDebt += o.totalPrice;
            }
        });

        document.getElementById('dashTotal').textContent = window.myOrdersData.length;
        document.getElementById('dashConfirmed').textContent = confirmed;
        document.getElementById('dashCompleted').textContent = completed;
        document.getElementById('dashDebt').textContent = Number(totalDebt).toLocaleString() + " so'm jami";

        // Dashboard dagi oxirgi xabarlar vidjeti
        fetch('/api/messages/dealer', { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } })
        .then(res => res.json()).then(data => {
            const msgs = data.messages || [];
            const container = document.getElementById('dealerDashboardLastMessages');
            if(!msgs.length) { container.innerHTML = '<p style="opacity:0.5;">Xabarlar mavjud emas</p>'; return; }
            let lastMsg = msgs[msgs.length - 1];
            let dot = (!lastMsg.isRead && lastMsg.senderRole === 'ADMIN') ? '<div class="dot"></div>' : '';
            container.innerHTML = `
                <div class="lm-item" onclick="showSection('chatSection')">
                    <div class="lm-item-left">
                        <div class="lm-item-avatar" style="background:var(--success-color);">A${dot}</div>
                        <div>
                            <div class="lm-name">Adminstrator</div>
                            <div class="lm-preview" style="opacity:0.7;">${lastMsg.text.length > 30 ? lastMsg.text.substring(0, 30) + '...' : lastMsg.text}</div>
                        </div>
                    </div>
                    <div class="lm-item-send">➤</div>
                </div>
            `;
        }).catch(err => console.error(err));
    };

    // Export to CSV
    window.exportOrdersToCSV = () => {
        if (window.myOrdersData.length === 0) {
            alert("Yuklab olish uchun buyurtmalar yo'q.");
            return;
        }

        let csvContent = "Sana,Mahsulot turi,Material nomi,Eni (m),Bo'yi (m),Kvadrat (m2),Soni,Narxi (m2),Jami summa (so'm),Holati\n";
        
        window.myOrdersData.forEach(o => {
            let date = o.createdAt.split('T')[0];
            let type = o.productType === 'Curtain' ? 'Parda' : 'Jalyuzi';
            let row = `"${date}","${type}","${o.materialName}",${o.width},${o.height},${o.adjustedArea},${o.quantity},${o.pricePerM2},${o.totalPrice},"${o.status}"`;
            csvContent += row + "\n";
        });

        const blob = new Blob(["\ufeff", csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = `Mening_Buyurtmalarim_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    // --- CHAT SYSTEM (DEALER LOGIC) ---
    window.chatInterval = null;

    window.refreshDealerMessages = async () => {
        try {
            const msgs = await fetchAPI('/messages');
            const msgBox = document.getElementById('dealerChatMessages');
            if(!msgBox) return;
            
            const lastCount = msgBox.children.length;
            const hasPlaceholder = msgBox.innerHTML.includes('Hali xabarlar');
            const isScrolledToBottom = msgBox.scrollHeight - msgBox.clientHeight <= msgBox.scrollTop + 10;
            
            if (msgs.length === 0) {
                if(lastCount !== 1 || !hasPlaceholder) {
                    msgBox.innerHTML = '<p style="opacity: 0.5; text-align: center; margin-top: auto; margin-bottom: auto;">Hali xabarlar yo\'q</p>';
                }
            } else if (msgs.length !== lastCount || lastCount === 0 || hasPlaceholder) {
                msgBox.innerHTML = '';
                msgs.forEach(m => {
                    const isMe = m.senderRole === 'DEALER';
                    const div = document.createElement('div');
                    div.className = isMe ? 'chat-bubble chat-me' : 'chat-bubble chat-them';
                    
                    const time = new Date(m.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
                    div.innerHTML = `${m.text} <span class="time">${time}</span>`;
                    msgBox.appendChild(div);
                });
                if (isScrolledToBottom || msgs.length !== lastCount) {
                    msgBox.scrollTop = msgBox.scrollHeight;
                }
            }
        } catch (e) { console.error(e); }
    };

    const chatForm = document.getElementById('dealerChatForm');
    if(chatForm) {
        chatForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const input = document.getElementById('dealerChatInput');
            const text = input.value.trim();
            if (!text) return;

            try {
                await fetchAPI('/messages', {
                    method: 'POST',
                    body: JSON.stringify({ text }) // don't need toUserId for dealer
                });
                input.value = '';
                refreshDealerMessages();
            } catch(e) { console.error(e); }
        });
    }

    // Load categories from API
    async function loadDealerCategories() {
        try {
            const categories = await fetchAPI('/categories');
            if (categorySelectEl) {
                categorySelectEl.innerHTML = '<option value="">-- Kategoriyani tanlang --</option>';
                categories.forEach(c => {
                    const opt = document.createElement('option');
                    opt.value = c.name;
                    opt.textContent = c.name;
                    categorySelectEl.appendChild(opt);
                });
            }
        } catch (e) { console.error(e); }
    }

    // Init update
    updateCalculations();
    loadDealerCategories();
    loadWarehouseOptions();
    fetchMyOrders(); // Automatically loads dashboard stats
});

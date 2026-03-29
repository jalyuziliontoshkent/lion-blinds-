// public/js/admin.js

document.addEventListener('DOMContentLoaded', () => {
    const user = getUser();
    if (!user || user.role !== 'ADMIN') {
        window.location.href = '/';
        return;
    }

    // Navigation logic
    window.showSection = (sectionId) => {
        ['dashboardSection', 'dealersSection', 'ordersSection', 'warehouseSection', 'reportsSection', 'chatSection', 'categoriesSection'].forEach(id => {
            const el = document.getElementById(id);
            if(el) el.classList.add('hidden');
        });
        document.getElementById(sectionId).classList.remove('hidden');
        
        // Update active nav button
        document.querySelectorAll('.nav-links .nav-link').forEach(btn => {
            btn.classList.remove('active');
        });
        
        let activeBtnId = '';
        if (sectionId === 'dashboardSection') activeBtnId = 'navDashboard';
        if (sectionId === 'dealersSection') activeBtnId = 'navDealers';
        if (sectionId === 'ordersSection') activeBtnId = 'navOrders';
        if (sectionId === 'warehouseSection') activeBtnId = 'navWarehouse';
        if (sectionId === 'reportsSection') activeBtnId = 'nav-reports';
        if (sectionId === 'chatSection') activeBtnId = 'nav-chat';
        
        let activeBtn = document.getElementById(activeBtnId);
        if (activeBtn) {
            activeBtn.classList.add('active');
        }

        if (sectionId === 'dashboardSection') loadDashboard();
        if (sectionId === 'dealersSection') loadDealers();
        if (sectionId === 'ordersSection') loadOrders();
        if (sectionId === 'warehouseSection') loadWarehouse();
        if (sectionId === 'reportsSection') loadReports();
        if (sectionId === 'chatSection') loadChatDealers();
        if (sectionId === 'categoriesSection') loadCategories();
        if (sectionId === 'warehouseSection') { loadCategories(); loadWarehouse(); }
    };

    // Logout
    window.logout = () => {
        localStorage.clear();
        window.location.href = '/';
    };

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', window.logout);
    }
    
    window.toggleTheme = () => {
        const bodyTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = bodyTheme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
    };

    // Modals
    window.openDealerModal = (dealer = null) => {
        const modal = document.getElementById('dealerModal');
        const title = document.getElementById('dealerModalTitle');
        document.getElementById('dealerForm').reset();
        
        if (dealer) {
            title.textContent = "Dillerni tahrirlash";
            document.getElementById('dealerId').value = dealer.id;
            document.getElementById('dealerName').value = dealer.name;
            document.getElementById('dealerLogin').value = dealer.username;
            document.getElementById('dealerPass').value = dealer.password;
            document.getElementById('dealerDebt').value = dealer.debtBalance;
        } else {
            title.textContent = "Yangi diller qo'shish";
            document.getElementById('dealerId').value = '';
        }
        modal.classList.remove('hidden');
    };

    window.openWarehouseModal = (item = null) => {
        const modal = document.getElementById('warehouseModal');
        const title = document.getElementById('warehouseModalTitle');
        document.getElementById('warehouseForm').reset();
        
        if (item) {
            title.textContent = "Mahsulotni tahrirlash";
            document.getElementById('whId').value = item.id;
            document.getElementById('whName').value = item.productName;
            document.getElementById('whCode').value = item.productCode;
            document.getElementById('whCategory').value = item.category || 'Parda';
            document.getElementById('whWidth').value = item.width || 0;
            document.getElementById('whHeight').value = item.height || 0;
            document.getElementById('whPrice').value = item.price || 0;
            document.getElementById('whQty').value = item.quantity;
            document.getElementById('whStatus').value = item.status;
            window.currentBase64Image = item.productImage || '';
            const preview = document.getElementById('whImagePreview');
            if (item.productImage) {
                preview.src = item.productImage;
                preview.style.display = 'block';
            } else {
                preview.style.display = 'none';
            }
        } else {
            title.textContent = "Yangi mahsulot";
            document.getElementById('whId').value = '';
            window.currentBase64Image = '';
            document.getElementById('whImagePreview').style.display = 'none';
        }
        document.getElementById('whImage').value = ''; // Reset file input
        modal.classList.remove('hidden');
    };

    window.openPaymentModal = (dealerId) => {
        document.getElementById('paymentForm').reset();
        document.getElementById('paymentDealerId').value = dealerId;
        document.getElementById('paymentModal').classList.remove('hidden');
    };

    window.closeModal = (id) => {
        document.getElementById(id).classList.add('hidden');
    };

    window.openDeliveryModal = (orderId) => {
        const order = window.ordersData.find(o => o.id === orderId);
        if (!order) return;
        document.getElementById('deliveryForm').reset();
        document.getElementById('deliveryOrderId').value = order.id;
        document.getElementById('deliveryCar').value = order.deliveryCar || '';
        document.getElementById('deliveryDriver').value = order.deliveryDriver || '';
        document.getElementById('deliveryPhone').value = order.deliveryPhone || '';
        document.getElementById('deliveryStatus').value = order.deliveryStatus || 'Kutilmoqda';
        document.getElementById('deliveryModal').classList.remove('hidden');
    };

    // Handle image file input
    document.getElementById('whImage').addEventListener('change', function() {
        const file = this.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                window.currentBase64Image = e.target.result;
                const preview = document.getElementById('whImagePreview');
                preview.src = e.target.result;
                preview.style.display = 'block';
            };
            reader.readAsDataURL(file);
        }
    });

    // Form Submits
    document.getElementById('dealerForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('dealerId').value;
        const payload = {
            name: document.getElementById('dealerName').value,
            username: document.getElementById('dealerLogin').value,
            password: document.getElementById('dealerPass').value,
            debtBalance: document.getElementById('dealerDebt').value
        };

        try {
            if (id) {
                await fetchAPI(`/dealers/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
            } else {
                await fetchAPI('/dealers', { method: 'POST', body: JSON.stringify(payload) });
            }
            closeModal('dealerModal');
            loadDealers();
            loadDashboard();
        } catch (e) {
            alert(e.message);
        }
    });

    document.getElementById('warehouseForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('whId').value;
        const payload = {
            productName: document.getElementById('whName').value,
            productCode: document.getElementById('whCode').value,
            category: document.getElementById('whCategory').value,
            width: document.getElementById('whWidth').value,
            height: document.getElementById('whHeight').value,
            price: document.getElementById('whPrice').value,
            quantity: document.getElementById('whQty').value,
            status: document.getElementById('whStatus').value,
            productImage: window.currentBase64Image || ''
        };

        try {
            if (id) {
                await fetchAPI(`/warehouse/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
            } else {
                await fetchAPI('/warehouse', { method: 'POST', body: JSON.stringify(payload) });
            }
            closeModal('warehouseModal');
            loadWarehouse();
        } catch (e) {
            alert(e.message);
        }
    });

    document.getElementById('paymentForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const dealerId = document.getElementById('paymentDealerId').value;
        const amount = document.getElementById('paymentAmount').value;
        try {
            await fetchAPI('/orders/payment', { 
                method: 'POST', 
                body: JSON.stringify({ dealerId, amount }) 
            });
            closeModal('paymentModal');
            loadDealers();
            loadDashboard();
            alert("To'lov qabul qilindi!");
        } catch (error) {
            alert(error.message);
        }
    });

    document.getElementById('deliveryForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const orderId = document.getElementById('deliveryOrderId').value;
        const payload = {
            deliveryCar: document.getElementById('deliveryCar').value,
            deliveryDriver: document.getElementById('deliveryDriver').value,
            deliveryPhone: document.getElementById('deliveryPhone').value,
            deliveryStatus: document.getElementById('deliveryStatus').value
        };
        try {
            await fetchAPI(`/orders/${orderId}/delivery`, { 
                method: 'PUT', 
                body: JSON.stringify(payload) 
            });
            closeModal('deliveryModal');
            loadOrders();
            alert("Yetkazish ma'lumotlari saqlandi!");
        } catch (error) {
            alert(error.message);
        }
    });

    // Loaders
    async function loadDashboard() {
        try {
            const stats = await fetchAPI('/reports/stats');
            const orders = await fetchAPI('/orders');
            document.getElementById('statTotalOrders').textContent = stats.totalOrders;
            document.getElementById('statTotalSales').textContent = Number(stats.totalSales).toLocaleString() + " so'm";
            document.getElementById('statTotalDebts').textContent = Number(stats.totalDebts).toLocaleString() + " so'm";
            
            // New advanced stats
            if (document.getElementById('statDailySales')) {
                document.getElementById('statDailySales').textContent = Number(stats.dailySales).toLocaleString() + " so'm";
                document.getElementById('statMonthlySales').textContent = Number(stats.monthlySales).toLocaleString() + " so'm";
                document.getElementById('statYearlySales').textContent = Number(stats.yearlySales).toLocaleString() + " so'm";
            }
            
            drawSalesChart(orders);

            const tbody = document.getElementById('statDealerStatsBody');
            tbody.innerHTML = '';
            stats.dealerSales.forEach(d => {
                tbody.innerHTML += `
                    <tr>
                        <td>${d.name}</td>
                        <td>${d.ordersCount}</td>
                        <td style="color: ${d.debt > 0 ? 'var(--danger-color)' : 'inherit'}">${Number(d.debt).toLocaleString()} so'm</td>
                    </tr>
                `;
            });

            // Top Dealers Logic
            const topDealersContainer = document.getElementById('topDealersCards');
            if (topDealersContainer) {
                topDealersContainer.innerHTML = '';
                const sortedDealers = [...stats.dealerSales].sort((a,b) => b.ordersCount - a.ordersCount).slice(0, 3);
                const medals = ['🥇', '🥈', '🥉'];
                
                if (sortedDealers.length === 0) {
                    topDealersContainer.innerHTML = `<p style="opacity: 0.6; text-align: center; grid-column: span 3;">Hozircha ma'lumot yo'q</p>`;
                } else {
                    sortedDealers.forEach((d, idx) => {
                        topDealersContainer.innerHTML += `
                            <div class="card text-center" style="display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 2rem 1rem;">
                                <div style="font-size: 3rem; margin-bottom: 0.5rem; text-shadow: 0 4px 10px rgba(0,0,0,0.1);">${medals[idx] || '🎖️'}</div>
                                <h3 style="margin-bottom: 0.25rem; font-size: 1.25rem;">${d.name}</h3>
                                <p style="color: var(--text-color); opacity: 0.7; font-size: 0.875rem;">${d.ordersCount} ta buyurtma</p>
                                <div style="margin-top: 1rem; padding: 0.5rem 1rem; background: rgba(0,0,0,0.03); border-radius: 999px;">
                                    <span style="font-weight: 600; color: ${d.debt > 0 ? 'var(--danger-color)' : 'var(--success-color)'};">
                                        ${Number(d.debt).toLocaleString()} so'm qarz
                                    </span>
                                </div>
                            </div>
                        `;
                    });
                }
            }
        } catch (e) { console.error(e); }
    }

    window.drawSalesChart = (orders) => {
        const canvas = document.getElementById('salesChartCanvas');
        if (!canvas) return;
        
        // Group orders by date (last 7 days)
        const dateMap = {};
        for(let i=6; i>=0; i--) {
            let d = new Date(); d.setDate(d.getDate() - i);
            dateMap[d.toLocaleDateString('uz-UZ', {day:'2-digit', month:'2-digit'})] = 0;
        }

        orders.forEach(o => {
            if (o.status !== 'REJECTED') {
                let dStr = new Date(o.createdAt).toLocaleDateString('uz-UZ', {day:'2-digit', month:'2-digit'});
                if (dateMap[dStr] !== undefined) {
                    dateMap[dStr] += o.totalPrice || 0;
                }
            }
        });

        const labels = Object.keys(dateMap);
        const data = Object.values(dateMap);

        if (window.salesChartInstance) {
            window.salesChartInstance.destroy();
        }

        const ctx = canvas.getContext('2d');
        window.salesChartInstance = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Kunlik Savdo (so\'m)',
                    data: data,
                    backgroundColor: '#20c997',
                    borderRadius: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { labels: { color: '#8a959d' } }
                },
                scales: {
                    y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#8a959d' } },
                    x: { grid: { display: false }, ticks: { color: '#8a959d' } }
                }
            }
        });
    };

    async function loadDealers() {
        try {
            const dealers = await fetchAPI('/dealers');
            const tbody = document.getElementById('dealersTableBody');
            tbody.innerHTML = '';
            
            // Store globally for edit modal
            window.dealersData = dealers;
            
            dealers.forEach(d => {
                tbody.innerHTML += `
                    <tr>
                        <td>${d.name}</td>
                        <td>${d.username}</td>
                        <td>${d.password}</td>
                        <td style="color: ${d.debtBalance > 0 ? 'var(--danger-color)' : 'inherit'}">${Number(d.debtBalance).toLocaleString()} so'm</td>
                        <td>
                            <button class="btn btn-outline" style="padding: 0.25rem 0.5rem; font-size: 0.75rem" onclick='openDealerModal(window.dealersData.find(x=>x.id==="${d.id}"))'>Tahrirlash</button>
                            <button class="btn btn-success" style="padding: 0.25rem 0.5rem; font-size: 0.75rem" onclick='openPaymentModal("${d.id}")'>To'lov</button>
                            <button class="btn btn-danger" style="padding: 0.25rem 0.5rem; font-size: 0.75rem" onclick='deleteDealer("${d.id}")'>O'chirish</button>
                        </td>
                    </tr>
                `;
            });
        } catch (e) { console.error(e); }
    }

    async function loadOrders() {
        try {
            const orders = await fetchAPI('/orders');
            window.ordersData = orders; // save to global for modal
            const tbody = document.getElementById('ordersTableBody');
            tbody.innerHTML = '';
            
            orders.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt)).forEach(i => {
                let badgeClass = 'badge-pending';
                let statusUz = 'Kutilmoqda';
                if (i.status === 'CONFIRMED') { badgeClass = 'badge-confirmed'; statusUz = 'Tasdiqlangan'; }
                if (i.status === 'COMPLETED') { badgeClass = 'badge-completed'; statusUz = 'Bajarilgan'; }
                if (i.status === 'REJECTED') { badgeClass = 'badge-danger'; statusUz = 'Bekor qilingan'; }
                
                let rejReasonHTML = (i.status === 'REJECTED' && i.rejectReason) ? `<div style="font-size: 0.75rem; color: var(--danger-color); margin-top: 4px;">Izoh: ${i.rejectReason}</div>` : '';

                let deliveryInfo = '-';
                if (i.deliveryStatus && i.deliveryStatus !== 'Kutilmoqda') {
                    deliveryInfo = `
                        <div style="font-size: 0.8rem;">
                            <div><b>Avto:</b> ${i.deliveryCar || '-'}</div>
                            <div><b>Haydovchi:</b> ${i.deliveryDriver || '-'} (${i.deliveryPhone || '-'})</div>
                            <div><b>Holat:</b> <span style="color:var(--primary-color)">${i.deliveryStatus}</span></div>
                        </div>
                    `;
                } else if (i.deliveryCar) {
                     deliveryInfo = `<div style="font-size: 0.8rem;"><b>Avto:</b> ${i.deliveryCar}</div>`;
                }

                tbody.innerHTML += `
                    <tr>
                        <td>${i.dealerName}<br><small style="opacity: 0.6;">${i.createdAt.split('T')[0]}</small></td>
                        <td>${i.productType === 'Curtain' ? 'Parda' : 'Jalyuzi'}</td>
                        <td>${i.materialName}</td>
                        <td>${i.width} x ${i.height}</td>
                        <td>${i.quantity}</td>
                        <td>${i.adjustedArea}</td>
                        <td>${i.pricePerM2} so'm</td>
                        <td><b>${i.totalPrice.toLocaleString()} so'm</b></td>
                        <td><span class="badge ${badgeClass}">${statusUz}</span>${rejReasonHTML}</td>
                        <td>${deliveryInfo}</td>
                        <td>
                            <select onchange="updateOrderStatus('${i.id}', this.value)" class="form-control" style="padding: 0.25rem; font-size: 0.8rem; width: 120px; margin-bottom: 0.5rem;">
                                <option value="" disabled selected>Holatini O'zgartirish</option>
                                <option value="CONFIRMED" ${i.status === 'CONFIRMED' ? 'disabled' : ''}>Tasdiqlash</option>
                                <option value="COMPLETED" ${i.status === 'COMPLETED' ? 'disabled' : ''}>Bajarildi</option>
                                <option value="REJECTED" ${i.status === 'REJECTED' ? 'disabled' : ''}>Rad etish</option>
                            </select>
                            <button class="btn btn-outline" style="padding: 0.25rem; font-size: 0.75rem; width: 120px;" onclick="openDeliveryModal('${i.id}')">🚘 Yetkazish</button>
                        </td>
                    </tr>
                `;
            });
        } catch (e) { console.error(e); }
    }

    async function loadWarehouse() {
        try {
            const items = await fetchAPI('/warehouse');
            const tbody = document.getElementById('warehouseTableBody');
            tbody.innerHTML = '';
            
            window.warehouseData = items;

            items.forEach(i => {
                let statusUz = i.status === 'Available' ? 'Bor' : (i.status === 'Sold' ? 'Sotildi' : "Yig'ilyapti");
                let imgTag = i.productImage ? `<img src="${i.productImage}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 4px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">` : `<div style="width: 50px; height: 50px; background: var(--light-bg); border-radius: 4px; display: flex; align-items: center; justify-content: center; font-size: 10px; color: var(--text-color); opacity: 0.5;">Yo'q</div>`;
                let w = i.width || 0;
                let h = i.height || 0;
                let p = i.price || 0;
                let cat = i.category || 'Parda';
                tbody.innerHTML += `
                    <tr>
                        <td style="width: 60px;">${imgTag}</td>
                        <td>${i.productName}</td>
                        <td style="font-weight: 600;">${i.productCode}</td>
                        <td><span class="badge" style="background: rgba(59, 130, 246, 0.1); color: var(--primary-color); padding: 0.25rem 0.5rem; border-radius: 4px; font-size: 0.75rem;">${cat}</span></td>
                        <td>${w}m x ${h}m</td>
                        <td>${Number(p).toLocaleString()} so'm</td>
                        <td>${i.quantity}</td>
                        <td>${statusUz}</td>
                        <td>
                            <button class="btn btn-outline" style="padding: 0.25rem 0.5rem; font-size: 0.75rem" onclick='openWarehouseModal(window.warehouseData.find(x=>x.id==="${i.id}"))'>Tahrirlash</button>
                            <button class="btn btn-danger" style="padding: 0.25rem 0.5rem; font-size: 0.75rem" onclick='deleteWarehouse("${i.id}")'>O'chirish</button>
                        </td>
                    </tr>
                `;
            });
        } catch (e) { console.error(e); }
    }

    // Actions
    window.deleteDealer = async (id) => {
        if (!confirm("Rostdan ham o'chirasizmi?")) return;
        try {
            await fetchAPI(`/dealers/${id}`, { method: 'DELETE' });
            loadDealers();
        } catch (e) { alert(e.message); }
    };

    window.deleteWarehouse = async (id) => {
        if (!confirm("Rostdan ham o'chirasizmi?")) return;
        try {
            await fetchAPI(`/warehouse/${id}`, { method: 'DELETE' });
            loadWarehouse();
        } catch (e) { alert(e.message); }
    };

    window.filterDealers = () => {
        const term = document.getElementById('dealerSearch').value.toLowerCase();
        const rows = document.querySelectorAll('#dealersTableBody tr');
        rows.forEach(r => {
            const text = r.textContent.toLowerCase();
            r.style.display = text.includes(term) ? '' : 'none';
        });
    };

    window.filterWarehouse = () => {
        const term = document.getElementById('warehouseSearch').value.toLowerCase();
        const rows = document.querySelectorAll('#warehouseTableBody tr');
        rows.forEach(r => {
            const text = r.textContent.toLowerCase();
            r.style.display = text.includes(term) ? '' : 'none';
        });
    };

    // Update order status
    window.updateOrderStatus = async (id, status) => {
        if (!status) return;
        let rejectReason = '';
        if (status === 'REJECTED') {
            rejectReason = prompt("Bekor qilish sababini kiriting (Dillerga ko'rinadi):");
            if (rejectReason === null) {
                loadOrders(); // Reset dropdown visually
                return;
            }
        }
        
        try {
            await fetchAPI(`/orders/${id}/status`, {
                method: 'PUT',
                body: JSON.stringify({ status, rejectReason })
            });
            loadOrders();
            loadDashboard(); // specifically to update debt and stats if confirmed
        } catch (e) { console.error(e); }
    };

    window.exportData = async (type) => {
        try {
            const data = await fetchAPI('/reports/export');
            if (type === 'excel') {
                const csv = Papa.unparse(data);
                const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                const link = document.createElement("a");
                const url = URL.createObjectURL(blob);
                link.setAttribute("href", url);
                link.setAttribute("download", "hisobot.csv");
                link.style.visibility = 'hidden';
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
            }
        } catch (e) {
            alert(e.message);
        }
    };

    // --- CHAT SYSTEM (ADMIN LOGIC - TELEGRAM STYLE) ---
    window.currentChatDealerId = null;
    window.chatInterval = null;

    window.loadChatDealers = async (silent = false) => {
        try {
            const listEl = document.getElementById('chatUsersList');
            const savedScroll = listEl ? listEl.scrollTop : 0;
            
            const users = await fetchAPI('/auth/users');
            const dealers = users.filter(u => u.role === 'DEALER');
            const allMessages = await fetchAPI('/messages').catch(() => []);
            
            // Map dealers to their last message
            dealers.forEach(d => {
                const dealerMessages = allMessages.filter(m => m.dealerId === d.id);
                if (dealerMessages.length > 0) {
                    d.lastMessage = dealerMessages[dealerMessages.length - 1];
                    d.lastMessageTime = new Date(d.lastMessage.createdAt);
                } else {
                    d.lastMessage = null;
                    d.lastMessageTime = new Date(0);
                }
            });

            // Sort by most recent message
            dealers.sort((a,b) => b.lastMessageTime - a.lastMessageTime);
            
            listEl.innerHTML = '';
            
            if (dealers.length === 0) {
                listEl.innerHTML = '<p style="padding: 1rem; text-align: center;">Dillerlar topilmadi</p>';
                return;
            }

            dealers.forEach(d => {
                const btn = document.createElement('div');
                btn.className = 'chat-user-item';
                btn.style.padding = '1rem 1.5rem';
                btn.style.borderBottom = '1px solid var(--border-color)';
                btn.style.cursor = 'pointer';
                btn.style.display = 'flex';
                btn.style.alignItems = 'center';
                btn.style.gap = '12px';
                btn.style.transition = 'background 0.2s';
                
                if (window.currentChatDealerId === d.id) {
                    btn.classList.add('active-chat');
                    btn.style.background = 'rgba(0,0,0,0.06)';
                }

                const initials = d.name.substring(0, 2).toUpperCase();
                
                let snippet = "Chatni ochish...";
                let timeStr = "";
                let isUnread = false;
                if (d.lastMessage) {
                    snippet = d.lastMessage.text;
                    const date = d.lastMessageTime;
                    const isToday = new Date().toDateString() === date.toDateString();
                    timeStr = isToday ? date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : date.toLocaleDateString();
                    if (d.lastMessage.senderRole === 'DEALER') {
                        isUnread = true;
                        snippet = `<strong>${snippet}</strong>`;
                        btn.style.borderLeft = '4px solid var(--primary-color)';
                        btn.style.background = 'rgba(59, 130, 246, 0.05)';
                    }
                }

                if (window.currentChatDealerId === d.id) {
                    btn.classList.add('active-chat');
                    btn.style.background = 'rgba(0,0,0,0.06)';
                    btn.style.borderLeft = 'none';
                }

                btn.innerHTML = `
                    <div style="width: 48px; height: 48px; min-width: 48px; background: var(--primary-color); color: var(--bg-color); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 1.1rem; position: relative;">
                        ${initials}
                        ${isUnread && window.currentChatDealerId !== d.id ? '<div style="position: absolute; top: 0; right: 0; width: 12px; height: 12px; background: red; border-radius: 50%; border: 2px solid var(--bg-color);"></div>' : ''}
                    </div>
                    <div style="flex:1; overflow: hidden; display: flex; flex-direction: column; justify-content: center;">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2px;">
                            <div style="font-weight: 600; font-size: 1.05rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${d.name}</div>
                            <div style="font-size: 0.75rem; opacity: ${isUnread ? '1' : '0.5'}; font-weight: ${isUnread ? 'bold' : 'normal'}; color: ${isUnread ? 'var(--primary-color)' : 'inherit'};">${timeStr}</div>
                        </div>
                        <div style="font-size: 0.85rem; opacity: ${isUnread ? '1' : '0.7'}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                            ${d.lastMessage && d.lastMessage.senderRole === 'ADMIN' ? 'Siz: ' : ''}${snippet}
                        </div>
                    </div>
                `;
                
                btn.onclick = () => openChatWithDealer(d.id, d.name, btn);
                
                btn.addEventListener('mouseover', () => { if(!btn.classList.contains('active-chat')) btn.style.background = 'rgba(0,0,0,0.03)'; });
                btn.addEventListener('mouseout',  () => { if(!btn.classList.contains('active-chat')) btn.style.background = 'transparent'; });
                
                listEl.appendChild(btn);
            });
            if (silent) {
                listEl.scrollTop = savedScroll;
            }
        } catch (e) { console.error(e); }
    };

    window.openChatWithDealer = (dealerId, dealerName, btnEl) => {
        document.querySelectorAll('.chat-user-item').forEach(b => {
            b.classList.remove('active-chat');
            b.style.background = 'transparent';
        });
        if (btnEl) {
            btnEl.classList.add('active-chat');
            btnEl.style.background = 'rgba(0,0,0,0.06)';
        }

        window.currentChatDealerId = dealerId;
        
        const initials = dealerName.substring(0,2).toUpperCase();
        document.getElementById('chatHeader').innerHTML = `
            <div style="width: 40px; height: 40px; background: var(--primary-color); color: var(--bg-color); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 1rem; margin-right: 12px;">${initials}</div>
            <div>
                <div style="font-size: 1.1rem;">${dealerName}</div>
                <div style="font-size: 0.8rem; font-weight: 400; opacity: 0.7; color: var(--success-color);">Online (avtomatik yangilanish)</div>
            </div>
        `;
        
        document.getElementById('chatInput').disabled = false;
        document.getElementById('chatSendBtn').disabled = false;

        if (window.chatInterval) clearInterval(window.chatInterval);
        refreshAdminMessages();
        window.chatInterval = setInterval(refreshAdminMessages, 3000);
    };

    window.refreshAdminMessages = async () => {
        if (!window.currentChatDealerId) return;
        try {
            const msgs = await fetchAPI(`/messages/${window.currentChatDealerId}`);
            const msgBox = document.getElementById('chatMessages');
            
            const isScrolledToBottom = msgBox.scrollHeight - msgBox.clientHeight <= msgBox.scrollTop + 10;
            
            // Check if messages changed length to know if we really need to redraw chat
            const lastCount = msgBox.children.length;
            if (msgs.length === 0) {
                if(lastCount !== 1 || msgBox.innerHTML.includes('...')) {
                    msgBox.innerHTML = '<p style="opacity: 0.5; text-align: center; margin-top: auto; margin-bottom: auto;">Suhbatni boshlang...</p>';
                }
            } else if (msgs.length !== lastCount || lastCount === 0 || msgBox.innerHTML.includes('...')) {
                msgBox.innerHTML = '';
                msgs.forEach(m => {
                    const isMe = m.senderRole === 'ADMIN';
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
            
            // Refresh sidebar quietly (without flashing screen if order changes)
            loadChatDealers(true);
        } catch (e) { console.error(e); }
    };

    const chatForm = document.getElementById('chatForm');
    if (chatForm) {
        chatForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const input = document.getElementById('chatInput');
            const text = input.value.trim();
            if (!text || !window.currentChatDealerId) return;

            try {
                await fetchAPI('/messages', {
                    method: 'POST',
                    body: JSON.stringify({ text, toUserId: window.currentChatDealerId })
                });
                input.value = '';
                refreshAdminMessages();
            } catch(e) { console.error(e); }
        });
    }

    // ===== CATEGORIES MANAGEMENT =====
    window.loadCategories = async () => {
        try {
            const [categories, warehouse] = await Promise.all([
                fetchAPI('/categories'),
                fetchAPI('/warehouse')
            ]);
            
            // Populate categories grid UI
            const listEl = document.getElementById('categoriesList');
            if (listEl) {
                if (categories.length === 0) {
                    listEl.innerHTML = `
                        <div class="category-card" style="grid-column: 1 / -1; min-height: 200px; display: flex; flex-direction: column; justify-content: center; align-items: center; border-style: dashed; opacity: 0.5;">
                            <span style="font-size: 3rem; margin-bottom: 1rem;">🏷️</span>
                            <p>Hali kategoriya qo'shilmagan. Yuqoridagi formadan foydalanib yangi kategoriya qo'shing.</p>
                        </div>
                    `;
                } else {
                    const icons = ['📦', '🏷️', '🏠', '✨', '🎨', '👔', '🧵', '🪡'];
                    
                    listEl.innerHTML = categories.map((c, index) => {
                        const productCount = warehouse.filter(p => p.category === c.name).length;
                        
                        // Use uploaded image if available, else a default or emoji-based one
                        const imageHtml = c.image 
                            ? `<img src="${c.image}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 50%;">`
                            : `<div class="category-icon">${icons[index % icons.length]}</div>`;
                        
                        return `
                            <div class="category-card">
                                <div class="category-icon" style="padding: 0; overflow: hidden; background: transparent; border: none;">
                                    ${imageHtml}
                                </div>
                                <div class="category-name">${c.name}</div>
                                <div class="category-count">${productCount} ta mahsulot</div>
                                <div class="category-actions">
                                    <button class="btn btn-danger" onclick="deleteCategory('${c.id}')">
                                        <span style="margin-right: 5px;">🗑️</span> O'chirish
                                    </button>
                                </div>
                            </div>
                        `;
                    }).join('');
                }
            }

            // Populate warehouse modal category dropdown
            const whCatEl = document.getElementById('whCategory');
            if (whCatEl) {
                const currentVal = whCatEl.value;
                whCatEl.innerHTML = '<option value="">-- Kategoriya tanlang --</option>';
                categories.forEach(c => {
                    const opt = document.createElement('option');
                    opt.value = c.name;
                    opt.textContent = c.name;
                    whCatEl.appendChild(opt);
                });
                if (currentVal) whCatEl.value = currentVal;
            }
        } catch (e) { console.error(e); }
    };

    window.deleteCategory = async (id) => {
        if (!confirm("Rostdan ham bu kategoriyani o'chirasizmi?")) return;
        try {
            await fetchAPI(`/categories/${id}`, { method: 'DELETE' });
            loadCategories();
        } catch (e) { alert(e.message); }
    };

    if (catForm) {
        catForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const nameInput = document.getElementById('newCategoryName');
            const fileInput = document.getElementById('newCategoryImage');
            const name = nameInput.value.trim();
            if (!name) return;

            let imageData = null;
            if (fileInput.files && fileInput.files[0]) {
                const reader = new FileReader();
                imageData = await new Promise((resolve) => {
                    reader.onload = (ev) => resolve(ev.target.result);
                    reader.readAsDataURL(fileInput.files[0]);
                });
            }

            try {
                await fetchAPI('/categories', {
                    method: 'POST',
                    body: JSON.stringify({ name, image: imageData })
                });
                nameInput.value = '';
                fileInput.value = '';
                loadCategories();
            } catch (e) { alert(e.message); }
        });
    }

    // Init
    loadDashboard();
    loadCategories();
});

/**
 * SyncContext.jsx
 * State management & integrasi WebSocket lokal untuk sinkronisasi pesanan
 * antara HP Salesman (Pencatat) dan Tablet Kasir via Wi-Fi lokal.
 * Beroperasi 100% offline tanpa membutuhkan koneksi internet publik.
 */

import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { SYNC_STATUS } from '../config/appConstants';

const SyncContext = createContext();

export const SyncProvider = ({ children }) => {
  const [syncStatus, setSyncStatus] = useState(SYNC_STATUS.LISTENING);
  const [connectedPeers, setConnectedPeers] = useState([
    { id: 'peer_hp_01', name: 'HP Salesman Doni', ip: '192.168.18.x', role: 'pencatat', status: 'online' },
  ]);
  const [incomingSalesOrders, setIncomingSalesOrders] = useState([
    {
      id: 'ORD-20261119-001',
      salesman: 'Doni Saputra',
      customer: 'Warung Bu Siti',
      itemsCount: 2,
      totalAmount: 485000,
      timestamp: new Date().toISOString(),
      status: 'pending_kasir',
      items: [
        { name: 'Minyak Goreng Bimoli 2L', uom: 'DUS', qty: 2, price: 180000 },
        { name: 'Gula Pasir Gulaku 1kg', uom: 'DUS', qty: 1, price: 125000 },
      ],
    },
  ]);

  const socketRef = useRef(null);

  // Inisialisasi koneksi WebSocket lokal ke backend port 8080
  useEffect(() => {
    let ws = null;
    try {
      const host = window.location.hostname || 'localhost';
      // Hubungkan ke port server backend (port 5000 sesuai konfigurasi .env)
      ws = new WebSocket(`ws://${host}:5000`);

      ws.onopen = () => {
        setSyncStatus(SYNC_STATUS.CONNECTED);
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'NEW_SALES_ORDER_ARRIVED' && msg.order) {
            setIncomingSalesOrders((prev) => {
              if (prev.some((o) => o.id === msg.order.id)) return prev;
              return [msg.order, ...prev];
            });
          }
        } catch (err) {
          console.warn('Gagal memproses pesan socket:', err);
        }
      };

      ws.onclose = () => {
        setSyncStatus(SYNC_STATUS.LISTENING);
      };

      ws.onerror = () => {
        setSyncStatus(SYNC_STATUS.OFFLINE);
      };

      socketRef.current = ws;
    } catch (err) {
      setSyncStatus(SYNC_STATUS.OFFLINE);
    }

    return () => {
      if (ws) ws.close();
    };
  }, []);

  /**
   * Kirim pesanan dari HP Salesman ke Tablet Kasir via WebSocket lokal & local state
   */
  const sendOrderToCashier = (orderPayload) => {
    const newOrder = {
      id: `ORD-${Date.now().toString().slice(-6)}`,
      timestamp: new Date().toISOString(),
      status: 'pending_kasir',
      ...orderPayload,
    };

    setIncomingSalesOrders((prev) => [newOrder, ...prev]);

    // Transmisi ke WebSocket server jika aktif
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(
        JSON.stringify({
          type: 'SALES_ORDER_SUBMIT',
          payload: newOrder,
        })
      );
    }

    return { success: true, orderId: newOrder.id };
  };

  /**
   * Kasir menerima & menarik order masuk ke keranjang kasir
   */
  const acceptOrderIntoCashier = (orderId) => {
    const order = incomingSalesOrders.find((o) => o.id === orderId);
    if (!order) return null;

    setIncomingSalesOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: 'processed' } : o))
    );
    return order;
  };

  return (
    <SyncContext.Provider
      value={{
        syncStatus,
        setSyncStatus,
        connectedPeers,
        incomingSalesOrders,
        pendingOrderCount: incomingSalesOrders.filter((o) => o.status === 'pending_kasir').length,
        sendOrderToCashier,
        acceptOrderIntoCashier,
      }}
    >
      {children}
    </SyncContext.Provider>
  );
};

export const useSync = () => useContext(SyncContext);

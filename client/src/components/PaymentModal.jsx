import React, { useEffect, useRef, useState } from 'react'
import { XIcon, CreditCardIcon, ClockIcon, CheckCircleIcon, AlertCircleIcon } from 'lucide-react'
import { useAppContext } from '../context/AppContext'
import toast from 'react-hot-toast'

const PAYMENT_DURATION = 120 // 2 minutes in seconds

const PaymentModal = ({ show, selectedSeats, lockId, expiresAt, onClose, onSuccess }) => {
    const { axios, authHeader } = useAppContext()
    const [timeLeft, setTimeLeft] = useState(PAYMENT_DURATION)
    const [status, setStatus] = useState('idle') // 'idle' | 'paying' | 'success' | 'expired'
    const timerRef = useRef(null)

    // Start countdown from lock expiry
    useEffect(() => {
        const lockExpiry = new Date(expiresAt).getTime()
        const updateTimer = () => {
            const remaining = Math.max(0, Math.floor((lockExpiry - Date.now()) / 1000))
            setTimeLeft(remaining)
            if (remaining === 0) {
                clearInterval(timerRef.current)
                setStatus('expired')
            }
        }
        updateTimer()
        timerRef.current = setInterval(updateTimer, 1000)
        return () => clearInterval(timerRef.current)
    }, [expiresAt])

    const formatTime = (secs) => {
        const m = Math.floor(secs / 60).toString().padStart(2, '0')
        const s = (secs % 60).toString().padStart(2, '0')
        return `${m}:${s}`
    }

    const urgencyColor = timeLeft > 60 ? 'text-green-400' : timeLeft > 30 ? 'text-yellow-400' : 'text-red-400'
    const progressPct = (timeLeft / PAYMENT_DURATION) * 100

    const handlePay = async () => {
        if (status === 'expired') return toast.error('Session expired. Please try again.')
        setStatus('paying')
        try {
            const { data } = await axios.post('/api/booking/create', {
                showId: show.showId,
                selectedSeats,
                lockId
            }, { headers: authHeader() })

            clearInterval(timerRef.current)
            if (data.success) {
                setStatus('success')
                setTimeout(() => {
                    onSuccess(data.booking)
                }, 1500)
            } else {
                setStatus('idle')
                toast.error(data.message)
            }
        } catch (err) {
            setStatus('idle')
            toast.error(err.message)
        }
    }

    const handleCancel = async () => {
        clearInterval(timerRef.current)
        try {
            await axios.post('/api/booking/release-lock', { lockId }, { headers: authHeader() })
        } catch (_) {}
        onClose()
    }

    if (status === 'success') {
        return (
            <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 backdrop-blur-sm px-4">
                <div className="bg-[#1a1a2e] border border-green-500/30 rounded-2xl p-10 text-center max-w-sm w-full shadow-2xl">
                    <CheckCircleIcon className="w-20 h-20 text-green-400 mx-auto mb-4" />
                    <h2 className="text-2xl font-bold text-white mb-2">Booking Confirmed!</h2>
                    <p className="text-gray-400 text-sm">Your seats have been successfully booked.</p>
                </div>
            </div>
        )
    }

    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 backdrop-blur-sm px-4">
            <div className="relative bg-[#1a1a2e] border border-white/10 rounded-2xl w-full max-w-md p-8 shadow-2xl">

                {/* Close */}
                {status !== 'paying' && (
                    <button onClick={handleCancel} className="absolute top-4 right-4 text-gray-400 hover:text-white transition">
                        <XIcon className="w-5 h-5" />
                    </button>
                )}

                {/* Header */}
                <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 bg-primary/20 rounded-lg">
                        <CreditCardIcon className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-white">Complete Payment</h2>
                        <p className="text-xs text-gray-400">Seats reserved — complete quickly</p>
                    </div>
                </div>

                {/* Timer */}
                <div className={`flex items-center gap-2 mb-2 ${urgencyColor}`}>
                    <ClockIcon className="w-4 h-4" />
                    <span className="font-mono font-bold text-lg">{formatTime(timeLeft)}</span>
                    <span className="text-xs text-gray-400">remaining</span>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-white/10 rounded-full h-1.5 mb-6">
                    <div
                        className={`h-1.5 rounded-full transition-all duration-1000 ${timeLeft > 60 ? 'bg-green-400' : timeLeft > 30 ? 'bg-yellow-400' : 'bg-red-400'}`}
                        style={{ width: `${progressPct}%` }}
                    />
                </div>

                {/* Booking summary */}
                <div className="bg-white/5 border border-white/10 rounded-xl p-4 mb-6 space-y-2">
                    <div className="flex justify-between text-sm">
                        <span className="text-gray-400">Movie</span>
                        <span className="text-white font-medium">{show.movieTitle}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                        <span className="text-gray-400">Seats</span>
                        <span className="text-white font-medium">{selectedSeats.join(', ')}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                        <span className="text-gray-400">Price per seat</span>
                        <span className="text-white font-medium">${show.showPrice}</span>
                    </div>
                    <div className="border-t border-white/10 pt-2 flex justify-between text-sm font-bold">
                        <span className="text-gray-300">Total</span>
                        <span className="text-primary">${show.showPrice * selectedSeats.length}</span>
                    </div>
                </div>

                {/* Mock payment note */}
                <div className="flex items-start gap-2 bg-blue-500/10 border border-blue-500/20 rounded-lg px-3 py-2 mb-6">
                    <AlertCircleIcon className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
                    <p className="text-xs text-blue-300">This is a mock payment. No real transaction will occur.</p>
                </div>

                {/* Expired state */}
                {status === 'expired' ? (
                    <div className="text-center">
                        <p className="text-red-400 font-semibold mb-3">Session Expired</p>
                        <p className="text-gray-400 text-sm mb-4">Your seat reservation has expired. Please select seats again.</p>
                        <button onClick={onClose} className="w-full py-3 bg-white/10 hover:bg-white/20 transition rounded-lg font-semibold text-white">
                            Go Back
                        </button>
                    </div>
                ) : (
                    <div className="flex gap-3">
                        <button
                            onClick={handleCancel}
                            disabled={status === 'paying'}
                            className="flex-1 py-3 border border-white/20 hover:bg-white/10 transition rounded-lg font-semibold text-gray-300 disabled:opacity-50 cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handlePay}
                            disabled={status === 'paying'}
                            className="flex-1 py-3 bg-primary hover:bg-primary-dull transition rounded-lg font-bold text-white disabled:opacity-60 cursor-pointer active:scale-95"
                        >
                            {status === 'paying' ? 'Processing...' : 'Pay Now'}
                        </button>
                    </div>
                )}
            </div>
        </div>
    )
}

export default PaymentModal

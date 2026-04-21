import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { assets } from '../assets/assets'
import Loading from '../components/Loading'
import { ArrowRightIcon, ClockIcon } from 'lucide-react'
import isoTimeFormat from '../lib/isoTimeFormat'
import BlurCircle from '../components/BlurCircle'
import toast from 'react-hot-toast'
import { useAppContext } from '../context/AppContext'
import PaymentModal from '../components/PaymentModal'

const SeatLayout = () => {
    const groupRows = [["A", "B"], ["C", "D"], ["E", "F"], ["G", "H"], ["I", "J"]]

    const { id, date } = useParams()
    const [selectedSeats, setSelectedSeats] = useState([])
    const [selectedTime, setSelectedTime] = useState(null)
    const [show, setShow] = useState(null)
    const [occupiedSeats, setOccupiedSeats] = useState([])

    // Payment modal state
    const [paymentModal, setPaymentModal] = useState(null) // null | { lockId, expiresAt, show info }
    const [locking, setLocking] = useState(false)

    const navigate = useNavigate()
    const { axios, authHeader, user, setShowAuthModal } = useAppContext()

    const getShow = async () => {
        try {
            const { data } = await axios.get(`/api/show/${id}`)
            if (data.success) setShow(data)
        } catch (error) {
            console.log(error)
        }
    }

    const handleSeatClick = (seatId) => {
        if (!selectedTime) return toast('Please select time first')
        if (!selectedSeats.includes(seatId) && selectedSeats.length >= 5) return toast('You can only select 5 seats')
        if (occupiedSeats.includes(seatId)) return toast('This seat is already booked or locked')
        setSelectedSeats(prev =>
            prev.includes(seatId) ? prev.filter(s => s !== seatId) : [...prev, seatId]
        )
    }

    const renderSeats = (row, count = 9) => (
        <div key={row} className="flex gap-2 mt-2">
            <div className="flex flex-wrap items-center justify-center gap-2">
                {Array.from({ length: count }, (_, i) => {
                    const seatId = `${row}${i + 1}`
                    return (
                        <button
                            key={seatId}
                            onClick={() => handleSeatClick(seatId)}
                            className={`h-8 w-8 rounded border border-primary/60 cursor-pointer text-xs font-medium transition
                             ${selectedSeats.includes(seatId) ? 'bg-primary text-white' : ''}
                             ${occupiedSeats.includes(seatId) ? 'opacity-40 cursor-not-allowed bg-gray-700' : ''}`}
                        >
                            {seatId}
                        </button>
                    )
                })}
            </div>
        </div>
    )

    const getOccupiedSeats = async () => {
        try {
            const { data } = await axios.get(`/api/booking/seats/${selectedTime.showId}`)
            if (data.success) {
                setOccupiedSeats(data.occupiedSeats)
            } else {
                toast.error(data.message)
            }
        } catch (error) {
            console.log(error)
        }
    }

    // Step 1: Lock seats → Step 2: Show payment modal
    const proceedToCheckout = async () => {
        if (!user) {
            setShowAuthModal(true)
            return
        }
        if (!selectedTime || !selectedSeats.length) {
            return toast.error('Please select a time and seats')
        }
        setLocking(true)
        try {
            const { data } = await axios.post('/api/booking/lock', {
                showId: selectedTime.showId,
                selectedSeats
            }, { headers: authHeader() })

            if (data.success) {
                setPaymentModal({
                    lockId: data.lockId,
                    expiresAt: data.expiresAt,
                    showId: selectedTime.showId,
                    movieTitle: show?.movie?.title || 'Movie',
                    showPrice: show?.show?.showPrice || 0
                })
            } else {
                toast.error(data.message)
                // Refresh occupied seats in case they changed
                getOccupiedSeats()
            }
        } catch (error) {
            toast.error(error.message)
        } finally {
            setLocking(false)
        }
    }

    // Payment success → navigate to my-bookings
    const handlePaymentSuccess = () => {
        setPaymentModal(null)
        toast.success('Booking confirmed! Redirecting...')
        setTimeout(() => navigate('/my-bookings'), 1000)
    }

    // Payment cancelled → refresh seats
    const handlePaymentClose = () => {
        setPaymentModal(null)
        setSelectedSeats([])
        if (selectedTime) getOccupiedSeats()
    }

    useEffect(() => { getShow() }, [])
    useEffect(() => { if (selectedTime) getOccupiedSeats() }, [selectedTime])

    return show ? (
        <div className='flex flex-col md:flex-row px-6 md:px-16 lg:px-40 py-30 md:pt-50'>
            {/* Available Timings */}
            <div className='w-60 bg-primary/10 border border-primary/20 rounded-lg py-10 h-max md:sticky md:top-30'>
                <p className='text-lg font-semibold px-6'>Available Timings</p>
                <div className='mt-5 space-y-1'>
                    {show.dateTime[date]?.map((item) => (
                        <div
                            key={item.time}
                            onClick={() => { setSelectedTime(item); setSelectedSeats([]) }}
                            className={`flex items-center gap-2 px-6 py-2 w-max rounded-r-md cursor-pointer transition
                                ${selectedTime?.time === item.time ? 'bg-primary text-white' : 'hover:bg-primary/20'}`}
                        >
                            <ClockIcon className="w-4 h-4" />
                            <p className='text-sm'>{isoTimeFormat(item.time)}</p>
                        </div>
                    ))}
                </div>
            </div>

            {/* Seats Layout */}
            <div className='relative flex-1 flex flex-col items-center max-md:mt-16'>
                <BlurCircle top="-100px" left="-100px" />
                <BlurCircle bottom="0" right="0" />
                <h1 className='text-2xl font-semibold mb-4'>Select your seat</h1>
                <img src={assets.screenImage} alt="screen" />
                <p className='text-gray-400 text-sm mb-6'>SCREEN SIDE</p>

                {/* Seat legend */}
                <div className='flex items-center gap-6 text-xs text-gray-400 mb-4'>
                    <span className='flex items-center gap-1.5'><span className='w-4 h-4 rounded border border-primary/60 inline-block' />Available</span>
                    <span className='flex items-center gap-1.5'><span className='w-4 h-4 rounded bg-primary inline-block' />Selected</span>
                    <span className='flex items-center gap-1.5'><span className='w-4 h-4 rounded bg-gray-700 opacity-40 inline-block' />Unavailable</span>
                </div>

                <div className='flex flex-col items-center mt-4 text-xs text-gray-300'>
                    <div className='grid grid-cols-2 md:grid-cols-1 gap-8 md:gap-2 mb-6'>
                        {groupRows[0].map(row => renderSeats(row))}
                    </div>
                    <div className='grid grid-cols-2 gap-11'>
                        {groupRows.slice(1).map((group, idx) => (
                            <div key={idx}>
                                {group.map(row => renderSeats(row))}
                            </div>
                        ))}
                    </div>
                </div>

                {selectedSeats.length > 0 && (
                    <div className='mt-8 text-sm text-gray-400'>
                        Selected: <span className='text-white font-medium'>{selectedSeats.join(', ')}</span>
                        {show?.show?.showPrice && (
                            <span className='ml-3 text-primary font-semibold'>
                                Total: ${show.show.showPrice * selectedSeats.length}
                            </span>
                        )}
                    </div>
                )}

                <button
                    onClick={proceedToCheckout}
                    disabled={locking}
                    className='flex items-center gap-1 mt-8 px-10 py-3 text-sm bg-primary hover:bg-primary-dull transition rounded-full font-medium cursor-pointer active:scale-95 disabled:opacity-60'
                >
                    {locking ? 'Locking seats...' : 'Proceed to Checkout'}
                    {!locking && <ArrowRightIcon strokeWidth={3} className="w-4 h-4" />}
                </button>
            </div>

            {/* Payment Modal */}
            {paymentModal && (
                <PaymentModal
                    show={paymentModal}
                    selectedSeats={selectedSeats}
                    lockId={paymentModal.lockId}
                    expiresAt={paymentModal.expiresAt}
                    onClose={handlePaymentClose}
                    onSuccess={handlePaymentSuccess}
                />
            )}
        </div>
    ) : (
        <Loading />
    )
}

export default SeatLayout

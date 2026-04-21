import React, { useEffect, useState } from 'react'
import Loading from '../components/Loading'
import BlurCircle from '../components/BlurCircle'
import timeFormat from '../lib/timeFormat'
import { dateFormat } from '../lib/dateFormat'
import { useAppContext } from '../context/AppContext'
import { CheckCircleIcon } from 'lucide-react'

const MyBookings = () => {
    const currency = import.meta.env.VITE_CURRENCY

    const { axios, authHeader, user, image_base_url, setShowAuthModal } = useAppContext()
    const [bookings, setBookings] = useState([])
    const [isLoading, setIsLoading] = useState(true)

    const getMyBookings = async () => {
        try {
            const { data } = await axios.get('/api/user/bookings', { headers: authHeader() })
            if (data.success) setBookings(data.bookings)
        } catch (error) {
            console.log(error)
        }
        setIsLoading(false)
    }

    useEffect(() => {
        if (user) {
            getMyBookings()
        } else {
            setIsLoading(false)
        }
    }, [user])

    if (isLoading) return <Loading />

    if (!user) {
        return (
            <div className='min-h-[80vh] flex flex-col items-center justify-center gap-4'>
                <p className='text-gray-400 text-lg'>Please login to view your bookings</p>
                <button onClick={() => setShowAuthModal(true)} className='px-6 py-2 bg-primary rounded-full font-medium'>Login</button>
            </div>
        )
    }

    return (
        <div className='relative px-6 md:px-16 lg:px-40 pt-30 md:pt-40 min-h-[80vh]'>
            <BlurCircle top="100px" left="100px" />
            <div><BlurCircle bottom="0px" left="600px" /></div>
            <h1 className='text-lg font-semibold mb-4'>My Bookings</h1>

            {bookings.length === 0 ? (
                <p className='text-gray-400 mt-8'>No bookings found.</p>
            ) : bookings.map((item, index) => (
                <div key={index} className='flex flex-col md:flex-row justify-between bg-primary/8 border border-primary/20 rounded-lg mt-4 p-2 max-w-3xl'>
                    <div className='flex flex-col md:flex-row'>
                        <img
                            src={image_base_url + item.show?.movie?.poster_path}
                            alt=""
                            className='md:max-w-45 aspect-video h-auto object-cover object-bottom rounded'
                        />
                        <div className='flex flex-col p-4'>
                            <p className='text-lg font-semibold'>{item.show?.movie?.title}</p>
                            <p className='text-gray-400 text-sm'>{timeFormat(item.show?.movie?.runtime)}</p>
                            <p className='text-gray-400 text-sm mt-auto'>{dateFormat(item.show?.showDateTime)}</p>
                        </div>
                    </div>

                    <div className='flex flex-col md:items-end md:text-right justify-between p-4'>
                        <div className='flex items-center gap-4'>
                            <p className='text-2xl font-semibold mb-3'>{currency}{item.amount}</p>
                            {item.isPaid && (
                                <span className='flex items-center gap-1 text-green-400 text-sm mb-3'>
                                    <CheckCircleIcon className='w-4 h-4' /> Paid
                                </span>
                            )}
                        </div>
                        <div className='text-sm'>
                            <p><span className='text-gray-400'>Total Tickets:</span> {item.bookedSeats.length}</p>
                            <p><span className='text-gray-400'>Seat Numbers:</span> {item.bookedSeats.join(", ")}</p>
                            <p><span className='text-gray-400'>Status:</span> <span className={item.status === 'BOOKED' ? 'text-green-400' : 'text-yellow-400'}>{item.status}</span></p>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    )
}

export default MyBookings

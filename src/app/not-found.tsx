import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-gray-300">404</h1>
        <p className="text-gray-600 mt-2 mb-6">Page not found</p>
        <Link href="/login" className="text-indigo-600 hover:text-indigo-700 font-medium">
          Go to login
        </Link>
      </div>
    </div>
  )
}

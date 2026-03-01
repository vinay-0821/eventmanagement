function Dashboard() {
  return (
    <div>
      <h1>Welcome to EventManagementApp</h1>
      <button onClick={() => {
        localStorage.removeItem('token')
        window.location.href = '/'
      }}>
        Logout
      </button>
    </div>
  )
}

export default Dashboard
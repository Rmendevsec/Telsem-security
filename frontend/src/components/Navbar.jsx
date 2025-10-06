import React, { useState } from 'react'
import './Navbar.css'
import logo from './logo.png'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext' // Adjust path as needed

function Navbar() {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const { user, logout } = useAuth() // Get user state and logout function from context

  const handleLogout = () => {
    logout()
    setIsDropdownOpen(false)
  }

  const toggleDropdown = () => {
    setIsDropdownOpen(!isDropdownOpen)
  }

  return (
    <div className='navbar'>
      <div className='logo'>
        <Link to='/' className='link'><img src={logo} alt="Logo" /></Link> 
      </div>
     
      <ul>
        <Link to='/' className='link'><li>Home</li></Link>  
        <Link to='/about' className='link'><li>About</li></Link>  
        <Link to='/ctf' className='link'><li>CTF</li></Link>  
        <Link to='/learn' className='link'><li>Learn</li></Link>  
      </ul>

      {/* Conditional rendering based on auth state */}
      {user ? (
        <div className="nav-auth">
          <div className="profile-container" onClick={toggleDropdown}>
            <div className="profile-icon">
              👤
            </div>
          </div>
          
          {isDropdownOpen && (
            <div className="profile-dropdown">
              <Link to="/dashboard" className="dropdown-item" onClick={() => setIsDropdownOpen(false)}>
                Dashboard
              </Link>
              <button className="dropdown-item" onClick={handleLogout}>
                Logout
              </button>
            </div>
          )}
        </div>
      ) : (
        <Link to='/login' className='login-btn'>Login</Link>
      )}
    </div>
  )
}

export default Navbar
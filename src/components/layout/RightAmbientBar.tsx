import React from 'react'

export const RightAmbientBar: React.FC = () => {
  return (
    <div className="right-ambient-bar">
      <div style={{ 
        width: '100%', 
        height: '100%', 
        background: 'linear-gradient(180deg, #f8f9fa 0%, #e9ecef 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <div style={{ 
          width: '40px', 
          height: '40px', 
          borderRadius: '50%',
          background: 'linear-gradient(45deg, #007bff, #0056b3)',
          opacity: 0.1
        }} />
      </div>
    </div>
  )
}
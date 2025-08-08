import React, { useState } from 'react'
import { useData } from '../../contexts/DataContext'

interface CurationPanelProps {
  activeTab: 'pinned' | 'favorites' | 'boards'
  onTabChange: (tab: 'pinned' | 'favorites' | 'boards') => void
}

export const CurationPanel: React.FC<CurationPanelProps> = ({ activeTab, onTabChange }) => {
  const { pinnedItems, favoriteItems, boards, unpinItem, unfavoriteItem, deleteBoard } = useData()
  const [showCreateBoard, setShowCreateBoard] = useState(false)
  const [newBoardTitle, setNewBoardTitle] = useState('')
  const [newBoardDescription, setNewBoardDescription] = useState('')

  const handleCreateBoard = async () => {
    if (newBoardTitle.trim()) {
      // This would be implemented in the data service
      setNewBoardTitle('')
      setNewBoardDescription('')
      setShowCreateBoard(false)
    }
  }

  const renderPinnedItems = () => (
    <div className="curation-content">
      {pinnedItems.length === 0 ? (
        <div className="empty-state">
          <p>No pinned items yet</p>
          <p className="empty-hint">Pin important tasks or goals to see them here</p>
        </div>
      ) : (
        pinnedItems.map((item) => (
          <div key={item.id} className="curation-item">
            <div className="item-header">
              <span className="item-type">{item.type}</span>
              <button 
                className="unpin-btn"
                onClick={() => unpinItem(item.id)}
                title="Unpin"
              >
                📌
              </button>
            </div>
            <div className="item-title">{item.title}</div>
            {item.description && (
              <div className="item-description">{item.description}</div>
            )}
            <div className="item-meta">
              <span className="item-date">
                Pinned {new Date(item.pinnedAt).toLocaleDateString()}
              </span>
            </div>
          </div>
        ))
      )}
    </div>
  )

  const renderFavoriteItems = () => (
    <div className="curation-content">
      {favoriteItems.length === 0 ? (
        <div className="empty-state">
          <p>No favorite items yet</p>
          <p className="empty-hint">Favorite tasks or goals to see them here</p>
        </div>
      ) : (
        favoriteItems.map((item) => (
          <div key={item.id} className="curation-item">
            <div className="item-header">
              <span className="item-type">{item.type}</span>
              <button 
                className="unfavorite-btn"
                onClick={() => unfavoriteItem(item.id)}
                title="Unfavorite"
              >
                ⭐
              </button>
            </div>
            <div className="item-title">{item.title}</div>
            {item.description && (
              <div className="item-description">{item.description}</div>
            )}
            <div className="item-meta">
              <span className="item-date">
                Favorited {new Date(item.favoritedAt).toLocaleDateString()}
              </span>
            </div>
          </div>
        ))
      )}
    </div>
  )

  const renderBoards = () => (
    <div className="curation-content">
      <div className="boards-header">
        <button 
          className="create-board-btn"
          onClick={() => setShowCreateBoard(true)}
        >
          + Create Board
        </button>
      </div>
      
      {showCreateBoard && (
        <div className="create-board-form">
          <h4>Create New Board</h4>
          <input
            type="text"
            placeholder="Board title"
            value={newBoardTitle}
            onChange={(e) => setNewBoardTitle(e.target.value)}
          />
          <textarea
            placeholder="Description (optional)"
            value={newBoardDescription}
            onChange={(e) => setNewBoardDescription(e.target.value)}
          />
          <div className="form-actions">
            <button 
              className="cancel-btn"
              onClick={() => setShowCreateBoard(false)}
            >
              Cancel
            </button>
            <button 
              className="create-btn"
              onClick={handleCreateBoard}
              disabled={!newBoardTitle.trim()}
            >
              Create
            </button>
          </div>
        </div>
      )}
      
      {boards.length === 0 ? (
        <div className="empty-state">
          <p>No boards yet</p>
          <p className="empty-hint">Create boards to organize your tasks and goals</p>
        </div>
      ) : (
        boards.map((board) => (
          <div key={board.id} className="board-item">
            <div className="board-header">
              <h4>{board.title}</h4>
              <div className="board-actions">
                <button className="edit-btn" title="Edit">
                  ✏️
                </button>
                <button 
                  className="delete-btn"
                  onClick={() => deleteBoard(board.id)}
                  title="Delete"
                >
                  🗑️
                </button>
              </div>
            </div>
            {board.description && (
              <p className="board-description">{board.description}</p>
            )}
            <div className="board-meta">
              <span className="item-count">
                {board.items.length} items
              </span>
              <span className="board-date">
                Created {new Date(board.createdAt).toLocaleDateString()}
              </span>
            </div>
          </div>
        ))
      )}
    </div>
  )

  return (
    <div className="curation-panel">
      <div className="curation-tabs">
        <button
          className={`tab-btn ${activeTab === 'pinned' ? 'active' : ''}`}
          onClick={() => onTabChange('pinned')}
        >
          📌 Pinned
        </button>
        <button
          className={`tab-btn ${activeTab === 'favorites' ? 'active' : ''}`}
          onClick={() => onTabChange('favorites')}
        >
          ⭐ Favorites
        </button>
        <button
          className={`tab-btn ${activeTab === 'boards' ? 'active' : ''}`}
          onClick={() => onTabChange('boards')}
        >
          📋 Boards
        </button>
      </div>
      
      <div className="curation-body">
        {activeTab === 'pinned' && renderPinnedItems()}
        {activeTab === 'favorites' && renderFavoriteItems()}
        {activeTab === 'boards' && renderBoards()}
      </div>
    </div>
  )
}
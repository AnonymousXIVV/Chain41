import React, { useState } from 'react';
import { articles as initialArticles } from '../knowledgeBase';
import './KnowledgeBase.css';

const KnowledgeBase = () => {
  const [articles, setArticles] = useState(initialArticles);
  const [searchTerm, setSearchTerm] = useState('');

  const handleSearch = (event) => {
    setSearchTerm(event.target.value);
  };

  const filteredArticles = articles.filter(article =>
    article.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    article.content.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="knowledge-base-container">
      <h1>Knowledge Base</h1>
      <input
        type="text"
        placeholder="Search articles"
        value={searchTerm}
        onChange={handleSearch}
      />
      <div className="articles-grid">
        {filteredArticles.map(article => (
          <div key={article.id} className="article-card">
            <h2>{article.title}</h2>
            <p className="category">{article.category}</p>
            <p>{article.content}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default KnowledgeBase;
import { useEffect } from 'react';

const UserWayWidget = () => {
  useEffect(() => {
    // Check if script already exists
    if (!document.querySelector('script[data-account]')) {
      const script = document.createElement('script');
      script.setAttribute('data-account', 'demo');
      script.src = 'https://cdn.userway.org/widget.js';
      script.async = true;
      document.body.appendChild(script);
    }
  }, []);

  return null;
};

export default UserWayWidget;

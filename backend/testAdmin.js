const axios = require('axios');

async function testStats() {
  try {
    // 1. Login as admin to get token
    const loginRes = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'admin@nearby.com',
      password: 'Admin@123'
    });
    
    const token = loginRes.data.token;
    console.log('Admin login successful.');

    // 2. Fetch stats
    const statsRes = await axios.get('http://localhost:5000/api/admin/stats', {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    console.log('Admin Stats Result:', JSON.stringify(statsRes.data, null, 2));

    // 3. Fetch users
    const usersRes = await axios.get('http://localhost:5000/api/admin/users', {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    console.log('Total Users Found:', usersRes.data.count);

  } catch (error) {
    console.error('Test failed:', error.response ? error.response.data : error.message);
  }
}

testStats();

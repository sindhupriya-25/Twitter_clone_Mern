import jwt from 'jsonwebtoken';

 const generateToken = (userId, res) => {
    const token = jwt.sign({ id: userId }, process.env.JWT_SECRET, {
        expiresIn: '30d',
    });
    const isDev = process.env.NODE_ENV !== 'production';
    const cookieOptions = {
        maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
        httpOnly: true,
        sameSite: isDev ? 'lax' : 'strict',
        secure: !isDev,
    };
    res.cookie('token', token, cookieOptions);
    // Log cookie metadata (do not print the token itself)
    console.log('Cookie set for user:', userId, 'options:', cookieOptions);
    return token;
}

export default generateToken;
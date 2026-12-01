const express = require('express');
const { check, body } = require('express-validator');

const authController = require('../controllers/auth');
const User = require('../models/user');

const router = express.Router();

router.get('/login', authController.getLogin);

router.get('/signup', authController.getSignup);

router.post(
    '/login',
    [
        body('email')
            .isEmail()
            .withMessage('Please enter a valid email address.')
            .normalizeEmail(),
        body(
            'password',
            'Password has to be valid.'
        )
            .isLength({ min: 5 })
            .isAlphanumeric()
            .trim(),
    ],
    authController.postLogin
);

// validator.jsの機能を使っている。「isAlphanumeric」などの追加条件も付けることが可能
router.post(
    '/signup',
    [
        check('email')
            .isEmail()
            .withMessage('Please enter a valid email.')
            .custom((value, { req }) => {// customヴァリデーターはtrueあるいはfalseを返すか､throw エラーを返すか､あるいはプロミスを返すかをチェックします｡
                // if (value === 'test@test.com') {
                //     throw new Error('This email address if forbidden.');
                // }
                // return true;
                return User.findOne({ email: value })
                    .then(userDoc => {
                        if (userDoc) {
                            return Promise.reject('E-Mail exists already, please pisk a different one.');// エラーとして渡される
                        }
                })
            })
            .normalizeEmail(),
        body(
            'password',
            'Please enter a password 以下省略(半角英数字で5文字以上でないといけません。)'
        )
            .isLength({ min: 5 })
            .isAlphanumeric()
            .trim(),
        body('confirmPassword')
            .trim()
            .custom((value, {req}) => {
                if (value !== req.body.password) {
                    throw new Error('Password have to match!');
                }
                return true
            })
    ],
    
    authController.postSignup
);

router.post('/logout', authController.postLogout);

router.get('/reset', authController.getReset);

router.post('/reset', authController.postReset);

router.get('/reset/:token', authController.getNewPasswod);

router.post('/new-password', authController.postNewPasswod);

module.exports = router;
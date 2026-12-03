const path = require('path');
const fs = require('fs');
const https = require('https');

const express = require('express');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');
const session = require('express-session');
const MongoDBStore = require('connect-mongodb-session')(session);
const csrf = require('csurf');
const flash = require('connect-flash');
const multer = require('multer');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');

const errorController = require('./controllers/error');
const User = require('./models/user');

const MONGODB_URI =
  // `mongodb://${process.env.MONGO_USER}:${process.env.MONGO_PASSWORD}@ac-yxbxt5z-shard-00-00.xzw7vnk.mongodb.net:27017,ac-yxbxt5z-shard-00-01.xzw7vnk.mongodb.net:27017,ac-yxbxt5z-shard-00-02.xzw7vnk.mongodb.net:27017/${process.env.MONGO_DEFAULT_DATABASE}?ssl=true&replicaSet=atlas-nvnrux-shard-0&authSource=admin&appName=Cluster0`;
  `mongodb+srv://${process.env.MONGO_USER}:${process.env.MONGO_PASSWORD}@cluster0.xzw7vnk.mongodb.net/${process.env.MONGO_DEFAULT_DATABASE}`

// const MONGODB_URI = 'mongodb://test_user_01:testuser01pass@ac-yxbxt5z-shard-00-00.xzw7vnk.mongodb.net:27017,ac-yxbxt5z-shard-00-01.xzw7vnk.mongodb.net:27017,ac-yxbxt5z-shard-00-02.xzw7vnk.mongodb.net:27017/shop?ssl=true&replicaSet=atlas-nvnrux-shard-0&authSource=admin&appName=Cluster0';
// const MONGODB_URI = 'mongodb+srv://maximilian:9u4biljMQc4jjqbe@cluster0-ntrwp.mongodb.net/shop?retryWrites=true';

const app = express();
const store = new MongoDBStore({
  uri: MONGODB_URI,
  collection: 'sessions'
});
const csrfProtection = csrf();

// const privateKey = fs.readFileSync('server.key');// 秘密鍵
// const certificate = fs.readFileSync('server.cert');// 証明書

const fileStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'images');//保存先の設定
  },
  filename: (req, file, cb) => {
    const timestamp = new Date().toISOString().replace(/:/g, '-');//Windowsでファイル名に使えない「:」が使えないので置き換え
    cb(null, timestamp + '-' + file.originalname);//ファイル名の設定
  }
});

const fileFilter = (req, file, cb) => {
  if (
    file.mimetype === 'image/jpeg' ||
    file.mimetype === 'image/jpg' ||
    file.mimetype === 'image/png'
  ) {
    cb(null, true);
  } else {
    cb(null, false);
  }
};

app.set('view engine', 'ejs');
app.set('views', 'views');

const adminRoutes = require('./routes/admin');
const shopRoutes = require('./routes/shop');
const authRoutes = require('./routes/auth');

const accessLogStream = fs.createWriteStream(
  path.join(__dirname, 'access.log'),
  { flags: 'a' }// appendを意味しファイルの最後に追加される
);

app.use(helmet());
app.use(compression());
app.use(morgan('combined', { stream: accessLogStream }));

app.use(bodyParser.urlencoded({ extended: false }));
app.use(multer({ storage: fileStorage, fileFilter: fileFilter }).single('image'));//name「image」の入力欄の内容を保存できるように設定
app.use(express.static(path.join(__dirname, 'public')));
app.use('/images', express.static(path.join(__dirname, 'images')));
app.use(
  session({
    secret: 'my secret',
    resave: false,
    saveUninitialized: false,
    store: store
  })
);
app.use(csrfProtection);// csrfトークンを全体で使えるようにする
app.use(flash());// エラーメッセージ表示をセッションで渡すやつ

app.use((req, res, next) => {
  res.locals.isAuthenticated = req.session.isLoggedIn;
  res.locals.csrfToken = req.csrfToken();
  next();
});

app.use((req, res, next) => {
  // throw new Error('sync Dummy');
  if (!req.session.user) {
    return next();
  }
  User.findById(req.session.user._id)
    .then(user => {
      if (!user) {
        return next();
      }
      req.user = user;
      next();
    })
    .catch(err => {
      next(new Error(err));
    });
});

app.use('/admin', adminRoutes);
app.use(shopRoutes);
app.use(authRoutes);

app.get('/500', errorController.get500);

app.use(errorController.get404);

app.use((req, res, next) => {
// app.use((error, req, res, next) => {
  // res.status(error.httpStatusCode).render(...);
  // res.redirect('/500');
  res.status(500).render('500', {
    pageTitle: 'Error!',
    path: '/500',
    isAuthenticated: req.session.isLoggedIn
  });
});

mongoose
  .connect(
    MONGODB_URI
  )
  .then(result => {
    // https.createServer({
    //   key: privateKey,
    //   cert: certificate
    // }, app).listen(process.env.PORT || 3000);
    app.listen(process.env.PORT || 3000);
  })
  .catch(err => {
    console.log(err);
  });

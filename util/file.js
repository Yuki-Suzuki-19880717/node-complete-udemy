const fs = require('fs');

const deleteFile = (filePath) => {
    // これは名前とその名前に関連するファイルを削除
    fs.unlink(filePath, (err) => {
        if (err) {
            throw (err);
        }
    });
}

exports.deleteFile = deleteFile;
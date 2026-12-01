const path = require('path')

module.exports = {
    target: 'node',
    entry: path.resolve(__dirname, 'src/index.ts'),
    mode: 'production',
    devtool: false,
    output: {
        path: path.resolve(__dirname, 'dist'),
        filename: 'index.js',
        libraryTarget: 'umd',
    },
    resolve: {
        extensions: ['.ts', '.js'],
    },
    module: {
        rules: [
            {
                test: /\.ts$/,
                use: 'ts-loader',
                exclude: /node_modules/,
            },
        ],
    },
    externals: [
        ({ request }, callback) => {
            if (/^(@angular\/|tabby-|rxjs|@ng-bootstrap|@ngx-translate|zone\.js|ngx-toastr)/.test(request)) {
                return callback(null, `commonjs ${request}`)
            }
            callback()
        },
    ],
}

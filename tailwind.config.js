module.exports = {
  content: ['./index.html', './js/**/*.js'],
  theme: {
                extend: {
                    fontFamily: {
                        sans: ['Inter', 'system-ui', 'sans-serif'],
                    },
                    colors: {
                        navy: {
                            950: '#07111e',
                            900: '#0b192c',
                            800: '#112240',
                            700: '#1d3557',
                        },
                        teal: {
                            accent: '#00a8cc',
                            sea: '#2ec4b6',
                        },
                        workspace: '#f4f7f9',
                    }
                }
            }
};

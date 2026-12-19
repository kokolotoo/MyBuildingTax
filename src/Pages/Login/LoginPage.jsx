import './login.css'
import { useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import { Input, Checkbox } from 'antd';
import { UserOutlined } from '@ant-design/icons';
import { FcGoogle } from 'react-icons/fc';
import { signIn, signInWithGoogle } from '@/Functions/FirebaseFunctions';
import DataContext from '../../Context/DataContext';
import { useSuccessModal } from '@/Hooks/ModalHook';

const loginPage = () => {
    const { setUser, setLogin } = useContext(DataContext)
    const { successLogin, contextHolder } = useSuccessModal();
    const [loginData, setLoginData] = useState({
        loginEmail: '',
        loginPass: ''
    });
    const [checkBox, setCheckBox] = useState(false)
    const [busy, setBusy] = useState(false);

    const login = async (e) => {
        e.preventDefault();

        if (busy) return;
        setBusy(true);
        try {
            const newUser = await signIn(loginData.loginEmail, loginData.loginPass, checkBox);
            if (!newUser) return;
            setUser(newUser);
            setLogin(true);
            setLoginData({ loginEmail: '', loginPass: '' });
            successLogin(newUser.user);
        } finally {
            setBusy(false);
        }
    };

    const loginWithGoogle = async () => {
        setBusy(true);
        try {
            const newUser = await signInWithGoogle(null, checkBox);
            if (!newUser) return;
            setUser(newUser);
            setLogin(true);
            successLogin(newUser.user);
        } finally {
            setBusy(false);
        }
    };

    return (

        <section className='login-container'>
            {contextHolder}
            <form className='loginForm' onSubmit={login}>
                <div>
                    <label htmlFor="email">Имейл:</label><br />
                    <Input
                        type="text"
                        name="email"
                        placeholder="Email"
                        required
                        prefix={<UserOutlined />}
                        onChange={(e) => setLoginData({ ...loginData, loginEmail: e.target.value })}
                    />

                </div>
                <div>
                    <label htmlFor="password">Парола:</label><br />
                    <Input.Password
                        type="password"
                        name="password"
                        placeholder="Password"
                        required
                        onChange={(e) => setLoginData({ ...loginData, loginPass: e.target.value })}
                    />

                </div>

                <Checkbox
                    checked={checkBox}
                    onChange={() => setCheckBox(prev => !prev)}
                >
                    <i className='i'>Запомни ме</i>
                </Checkbox>


                <button type="submit" disabled={busy}>Вход</button>
                <button type="button" className="google-login-button" onClick={loginWithGoogle} disabled={busy}>
                    <FcGoogle aria-hidden="true" size={20} /> Вход с Google
                </button>

                <footer className='footer'>
                    <Link to='/registration' >Нямам регистрация </Link>
                    <Link to='/forgot-pass' >Забравена парола </Link>
                    <Link to='/' >Начална страница </Link>
                </footer>

            </form>

        </section>


    );
}

export default loginPage;

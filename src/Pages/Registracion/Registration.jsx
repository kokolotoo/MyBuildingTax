import { useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import styles from './reg.module.css'
import { EyeInvisibleOutlined, EyeTwoTone, UserOutlined } from '@ant-design/icons';
import { FcGoogle } from 'react-icons/fc';
import { Input, Select, Space } from 'antd';
import { sumbmit, signInWithGoogle } from '@/Functions/FirebaseFunctions';
import DataContext from '@/Context/DataContext';
import { useSuccessModal } from '@/Hooks/ModalHook';


const Registration = () => {
    const [passwordVisible, setPasswordVisible] = useState(false);
    const [busy, setBusy] = useState(false);
    const { setUser, setLogin } = useContext(DataContext)
    const { successLogin, contextHolder } = useSuccessModal();
    const [formdata, setFormdata] = useState(
        {
            mail: '',
            password: '',
            confirmPassword: '',
            apartment: null

        }
    )

    const registration = async (e) => {
        e.preventDefault()
        if (busy) return;
        setBusy(true);
        try {
            const newUser = await sumbmit(formdata);
            if (newUser) finishRegistration(newUser);
        } finally {
            setBusy(false);
        }
    }

    const finishRegistration = (newUser) => {
        setLogin(true);
        setUser(newUser);
        setFormdata({ mail: '', password: '', confirmPassword: '', apartment: null });
        successLogin(newUser.user);
    };

    const registerWithGoogle = async () => {
        if (!Number.isInteger(formdata.apartment)) {
            alert('Избери номер на апартамент от 1 до 24.');
            return;
        }
        setBusy(true);
        try {
            const newUser = await signInWithGoogle(formdata.apartment);
            if (newUser) finishRegistration(newUser);
        } finally {
            setBusy(false);
        }
    };

    return (
        <form className={styles.container} onSubmit={registration}>
            {contextHolder}
            <Space direction="vertical"  >
                <label htmlFor="Email">Имейл</label>
                <Input
                    placeholder="Email"
                    required
                    prefix={<UserOutlined />}
                    value={formdata.mail}
                    onChange={(e) =>
                        setFormdata({ ...formdata, mail: e.target.value })
                    }
                />
                <hr />
            </Space>

            <Space direction='vertical'>
                <label htmlFor="Password">Парола</label>
                <Input.Password
                    placeholder="Password"
                    iconRender={visible => (visible ? <EyeTwoTone /> : <EyeInvisibleOutlined />)}
                    visibilityToggle={{ visible: passwordVisible, onVisibleChange: setPasswordVisible }}
                    required
                    value={formdata.password}
                    onChange={(e) =>
                        setFormdata({ ...formdata, password: e.target.value })
                    }
                />

                <label htmlFor="Email">Повтори парола </label>
                <Input.Password
                    placeholder="Confirm password"
                    visibilityToggle={{ visible: passwordVisible, onVisibleChange: setPasswordVisible }}
                    required
                    value={formdata.confirmPassword}
                    onChange={(e) =>
                        setFormdata({ ...formdata, confirmPassword: e.target.value })
                    }
                />
            </Space>

            <Space direction='vertical'>
                <label htmlFor="Apartment">Апартамент № </label>
                <Select
                    aria-label="Избери апартамент"
                    placeholder="Избери апартамент"
                    value={formdata.apartment ?? undefined}
                    onChange={(number) => setFormdata({ ...formdata, apartment: number })}
                    options={Array.from({ length: 24 }, (_, index) => ({
                        value: index + 1,
                        label: `Апартамент ${index + 1}`,
                    }))}
                    disabled={busy}
                    style={{ width: 220 }}
                />
            </Space>
            <br />
            <button type='submit' className={styles.submitBtn} disabled={busy}>Регистрация</button>
            <button type='button' className={`${styles.submitBtn} ${styles.googleButton}`} onClick={registerWithGoogle} disabled={busy}>
                <FcGoogle aria-hidden="true" size={20} /> Регистрация с Google
            </button>

            <br />
            <Link to={'/login'}>Имам регистрация</Link>
            <br />
            <Link to={'/'}>Начална страница</Link>

        </form>
    );
}

export default Registration;

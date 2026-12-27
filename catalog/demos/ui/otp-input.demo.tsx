import { useState } from 'react';
import { Button, OTPInput, OTPInputGroup, OTPInputSeparator, OTPInputSlot, Label } from '@publikit/ui';
import { defineDemo } from '../../kit';

const SIX = [0, 1, 2, 3, 4, 5] as const;
const DIGITS = 'digits';

function DefaultValue() {
  return (
    <OTPInput maxLength={6} defaultValue="4821" aria-label="Prefilled code">
      <OTPInputGroup>
        {SIX.map((index) => (
          <OTPInputSlot key={index} index={index} />
        ))}
      </OTPInputGroup>
    </OTPInput>
  );
}

function Basic() {
  return (
    <OTPInput maxLength={6} aria-label="Verification code">
      <OTPInputGroup>
        {SIX.map((index) => (
          <OTPInputSlot key={index} index={index} />
        ))}
      </OTPInputGroup>
    </OTPInput>
  );
}

function WithSeparator() {
  const [value, setValue] = useState('4821');
  return (
    <OTPInput maxLength={6} value={value} onValueChange={setValue} aria-label="Verification code in two groups">
      <OTPInputGroup>
        <OTPInputSlot index={0} />
        <OTPInputSlot index={1} />
        <OTPInputSlot index={2} />
      </OTPInputGroup>
      <OTPInputSeparator />
      <OTPInputGroup>
        <OTPInputSlot index={3} />
        <OTPInputSlot index={4} />
        <OTPInputSlot index={5} />
      </OTPInputGroup>
    </OTPInput>
  );
}

function FourDigitPin() {
  return (
    <OTPInput maxLength={4} pattern={DIGITS} inputMode="numeric" aria-label="PIN">
      <OTPInputGroup>
        <OTPInputSlot index={0} />
        <OTPInputSlot index={1} />
        <OTPInputSlot index={2} />
        <OTPInputSlot index={3} />
      </OTPInputGroup>
    </OTPInput>
  );
}

function States() {
  const [invalidCode, setInvalidCode] = useState('123456');
  return (
    <div className="grid gap-4">
      <div className="grid gap-2">
        <span className="text-xs text-muted-foreground">Invalid</span>
        <OTPInput maxLength={6} value={invalidCode} onValueChange={setInvalidCode} aria-invalid aria-label="Invalid code">
          <OTPInputGroup>
            {SIX.map((index) => (
              <OTPInputSlot key={index} index={index} />
            ))}
          </OTPInputGroup>
        </OTPInput>
      </div>
      <div className="grid gap-2">
        <span className="text-xs text-muted-foreground">Disabled</span>
        <OTPInput maxLength={6} value="902" disabled aria-label="Disabled code">
          <OTPInputGroup>
            {SIX.map((index) => (
              <OTPInputSlot key={index} index={index} />
            ))}
          </OTPInputGroup>
        </OTPInput>
      </div>
    </div>
  );
}

function AuthenticatorCode() {
  return (
    <div className="grid gap-2">
      <Label htmlFor="otp-totp">Authenticator code</Label>
      <OTPInput id="otp-totp" maxLength={6} pattern={DIGITS} inputMode="numeric" passwordManagerPolicy="allow">
        <OTPInputGroup>
          {SIX.map((index) => (
            <OTPInputSlot key={index} index={index} />
          ))}
        </OTPInputGroup>
      </OTPInput>
    </div>
  );
}

const EXPECTED = '246810';

function VerifyEmail() {
  const [code, setCode] = useState('');
  const [status, setStatus] = useState<'idle' | 'wrong' | 'ok'>('idle');
  return (
    <form
      className="grid max-w-sm gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        setStatus(code === EXPECTED ? 'ok' : 'wrong');
      }}
    >
      <Label htmlFor="otp-email">Enter the code we sent to hollis@example.com</Label>
      <OTPInput
        id="otp-email"
        maxLength={6}
        pattern={DIGITS}
        inputMode="numeric"
        value={code}
        aria-invalid={status === 'wrong' || undefined}
        aria-describedby="otp-email-hint"
        onValueChange={(value) => {
          setCode(value);
          setStatus('idle');
        }}
      >
        <OTPInputGroup>
          <OTPInputSlot index={0} />
          <OTPInputSlot index={1} />
          <OTPInputSlot index={2} />
        </OTPInputGroup>
        <OTPInputSeparator />
        <OTPInputGroup>
          <OTPInputSlot index={3} />
          <OTPInputSlot index={4} />
          <OTPInputSlot index={5} />
        </OTPInputGroup>
      </OTPInput>
      <p id="otp-email-hint" className={status === 'wrong' ? 'text-sm text-destructive' : 'text-sm text-muted-foreground'}>
        {status === 'wrong' ? 'That code is not right. Try 246810.' : status === 'ok' ? 'Verified.' : 'The demo code is 246810.'}
      </p>
      <div>
        <Button type="submit" disabled={code.length < 6}>
          Verify
        </Button>
      </div>
    </form>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'OTP Input',
  description: 'A one-time code typed into separate slots, backed by a single input.',
  covers: ['OTPInput', 'OTPInputGroup', 'OTPInputSlot', 'OTPInputSeparator'],
  stories: [
    { name: 'Basic', description: 'Six slots, uncontrolled. Click a slot and type; paste fills all of them.', render: Basic },
    { name: 'Default value', description: 'Uncontrolled with `defaultValue`; typing keeps working.', render: DefaultValue },
    { name: 'With separator', description: 'Two groups, partly filled (controlled).', render: WithSeparator },
    { name: 'Four-digit PIN', description: '`pattern` limits input to digits.', render: FourDigitPin },
    { name: 'States', render: States },
    {
      name: 'Password manager allowed',
      description: '`passwordManagerPolicy="allow"` for TOTP codes: `one-time-code` autofill stays on.',
      render: AuthenticatorCode,
    },
    { name: 'Verify email', description: 'Controlled value with an invalid state after a wrong code.', render: VerifyEmail },
  ],
});
